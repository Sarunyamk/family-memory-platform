import type { MediaType, MediaPurpose, MediaUploadContextType } from "@/generated/prisma/client";
import {
  consentHoldError,
  sourceNotReadyError,
  validationFailedError,
} from "@/server/http/api-errors";
import type { DbClient } from "@/server/families/family-access";
import { isUuid } from "@/lib/validation/is-uuid";

const FAMILY_LIBRARY_IMAGE_PURPOSES: ReadonlySet<MediaPurpose> = new Set([
  "profile_portrait",
  "profile_card_image",
]);

export type BoardImageMediaCandidate = {
  id: string;
  familyId: string | null;
  type: MediaType;
  purpose: MediaPurpose;
  status: "processing" | "ready" | "failed";
  visibility: "visible" | "hidden";
  consentHold: boolean;
  width: number | null;
  height: number | null;
  upload: {
    contextType: MediaUploadContextType;
    contextId: string;
    purpose: MediaPurpose | null;
  } | null;
};

export type BoardImageMediaEligibility =
  | {
      ok: true;
      media: {
        id: string;
        width: number | null;
        height: number | null;
        aspectRatio: number | null;
      };
    }
  | {
      ok: false;
      code:
        | "INVALID_MEDIA_SOURCE"
        | "INVALID_MEDIA_TYPE"
        | "MEDIA_HIDDEN"
        | "MEDIA_CONSENT_HOLD"
        | "MEDIA_NOT_READY";
    };

/**
 * Pure eligibility matrix for Board image objects (ADR-0033 bounded reuse):
 * - ready/visible/non-hold Family profile-library images (member context), or
 * - images uploaded under this exact Board's upload context.
 * Group/draft/Capsule/other-board sources are rejected; video is rejected.
 * Hidden/held/not-ready states map to their distinct errors.
 */
export function resolveBoardImageMediaEligibility(params: {
  media: BoardImageMediaCandidate | null;
  familyId: string;
  boardId: string;
}): BoardImageMediaEligibility {
  const { media, familyId, boardId } = params;
  if (!media || media.familyId !== familyId) {
    return { ok: false, code: "INVALID_MEDIA_SOURCE" };
  }
  if (media.type !== "image") {
    return { ok: false, code: "INVALID_MEDIA_TYPE" };
  }
  const upload = media.upload;
  const fromFamilyLibrary =
    upload?.contextType === "member" &&
    upload.purpose !== null &&
    FAMILY_LIBRARY_IMAGE_PURPOSES.has(upload.purpose) &&
    FAMILY_LIBRARY_IMAGE_PURPOSES.has(media.purpose);
  const fromSameBoardUpload =
    upload?.contextType === "board" &&
    upload.contextId === boardId &&
    upload.purpose === "board_object_image" &&
    media.purpose === "board_object_image";
  if (!fromFamilyLibrary && !fromSameBoardUpload) {
    return { ok: false, code: "INVALID_MEDIA_SOURCE" };
  }
  if (media.visibility === "hidden") {
    return { ok: false, code: "MEDIA_HIDDEN" };
  }
  if (media.consentHold) {
    return { ok: false, code: "MEDIA_CONSENT_HOLD" };
  }
  if (media.status !== "ready") {
    return { ok: false, code: "MEDIA_NOT_READY" };
  }
  const aspectRatio =
    media.width !== null && media.height !== null && media.width > 0 && media.height > 0
      ? media.width / media.height
      : null;
  return {
    ok: true,
    media: {
      id: media.id,
      width: media.width,
      height: media.height,
      aspectRatio,
    },
  };
}

export async function assertBoardImageMediaEligible(params: {
  db: DbClient;
  familyId: string;
  boardId: string;
  mediaId: string;
  field?: string;
}): Promise<{
  id: string;
  width: number | null;
  height: number | null;
  aspectRatio: number | null;
}> {
  const field = params.field ?? "mediaId";
  if (!isUuid(params.mediaId)) {
    throw validationFailedError([{ field, code: "INVALID_MEDIA_SOURCE" }]);
  }
  const media = await params.db.media.findUnique({
    where: { id: params.mediaId },
    select: {
      id: true,
      familyId: true,
      type: true,
      purpose: true,
      status: true,
      visibility: true,
      consentHold: true,
      width: true,
      height: true,
      upload: { select: { contextType: true, contextId: true, purpose: true } },
    },
  });
  const result = resolveBoardImageMediaEligibility({
    media,
    familyId: params.familyId,
    boardId: params.boardId,
  });
  if (result.ok) return result.media;
  if (result.code === "MEDIA_CONSENT_HOLD") throw consentHoldError();
  if (result.code === "MEDIA_NOT_READY") throw sourceNotReadyError();
  throw validationFailedError([{ field, code: result.code }]);
}
