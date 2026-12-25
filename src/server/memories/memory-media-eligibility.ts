import type { PrismaClient } from "@/generated/prisma/client";
import { MEMORY_LIMITS } from "@/domain/constants/memories";
import { validationFailedError } from "@/server/http/api-errors";

const FAMILY_LIBRARY_IMAGE_PURPOSES = new Set(["profile_portrait", "profile_card_image"]);
const MEMORY_SCENE_PURPOSES = new Set(["memory_scene_image", "memory_scene_video"]);
const MEMORY_COVER_PURPOSES = new Set(["memory_cover", "memory_scene_image", "memory_scene_video"]);

export type MemoryMediaRole = "cover" | "scene";

export type EligibleMemoryMedia = {
  id: string;
  type: "image" | "video";
  status: string;
  durationSeconds: number | null;
};

/**
 * Bounded reuse for Memories draft media: accepts ready Family-wide profile
 * library images or media uploaded under this exact memory's draft upload
 * context. Other draft contexts, hidden/consent-hold, and failed media are
 * never eligible; publish is responsible for requiring ready media.
 */
export async function assertMemoryMediaEligible(params: {
  db: Pick<PrismaClient, "media">;
  familyId: string;
  memoryId: string | null;
  mediaId: string;
  role: MemoryMediaRole;
}): Promise<EligibleMemoryMedia> {
  const { db, familyId, memoryId, mediaId, role } = params;
  const media = await db.media.findUnique({
    where: { id: mediaId },
    select: {
      id: true,
      familyId: true,
      type: true,
      purpose: true,
      status: true,
      visibility: true,
      consentHold: true,
      durationSeconds: true,
      upload: { select: { contextType: true, contextId: true, purpose: true } },
    },
  });
  if (!media || media.familyId !== familyId) {
    throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA" }]);
  }
  if (media.visibility === "hidden") {
    throw validationFailedError([{ field: "mediaId", code: "MEDIA_HIDDEN" }]);
  }
  if (media.consentHold) {
    throw validationFailedError([{ field: "mediaId", code: "MEDIA_CONSENT_HOLD" }]);
  }
  if (media.status === "failed") {
    throw validationFailedError([{ field: "mediaId", code: "MEDIA_NOT_READY" }]);
  }
  const upload = media.upload;
  const fromFamilyLibrary =
    upload?.contextType === "member" &&
    upload.purpose !== null &&
    FAMILY_LIBRARY_IMAGE_PURPOSES.has(upload.purpose) &&
    FAMILY_LIBRARY_IMAGE_PURPOSES.has(media.purpose) &&
    media.type === "image" &&
    media.status === "ready";
  const sameDraftPurposes = role === "cover" ? MEMORY_COVER_PURPOSES : MEMORY_SCENE_PURPOSES;
  const fromSameMemoryDraft =
    memoryId !== null &&
    upload?.contextType === "memory_draft" &&
    upload.contextId === memoryId &&
    sameDraftPurposes.has(upload.purpose) &&
    upload.purpose === media.purpose;
  if (!fromFamilyLibrary && !fromSameMemoryDraft) {
    throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA_SOURCE" }]);
  }
  if (
    media.type === "video" &&
    media.durationSeconds !== null &&
    media.durationSeconds > MEMORY_LIMITS.videoMaxDurationSeconds
  ) {
    throw validationFailedError([{ field: "mediaId", code: "VIDEO_TOO_LONG" }]);
  }
  return {
    id: media.id,
    type: media.type,
    status: media.status,
    durationSeconds: media.durationSeconds,
  };
}
