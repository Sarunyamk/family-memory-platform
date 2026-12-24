import type { PrismaClient, User } from "@/generated/prisma/client";
import {
  MEDIA_ACCESS_URL_POLICY,
  isVariantAllowedForMediaType,
  type MediaAccessVariant,
  type MediaVariantKind,
} from "@/domain/constants/media";
import { isUuid } from "@/lib/validation/is-uuid";
import {
  consentHoldError,
  notFoundOrNoAccessError,
  serviceUnavailableError,
  sourceNotReadyError,
  validationFailedError,
} from "@/server/http/api-errors";
import { requireActiveFamilyMembership } from "./media-authorization";
import type { MediaObjectStorage } from "./media-object-storage";

export type MediaAccessUrlResult = {
  url: string;
  expiresAt: string;
};

function resolveVariantKind(variant: MediaAccessVariant): MediaVariantKind {
  return variant === "download" ? "primary" : variant;
}

/**
 * Issues a short-lived signed URL only after current membership, media
 * readiness/visibility/consent checks. URLs are never stored or audited, and
 * a fresh check is required for every new request.
 */
export async function issueMediaAccessUrl(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  actor: User;
  familyId: string;
  mediaId: string;
  variant: MediaAccessVariant;
  now?: Date;
}): Promise<MediaAccessUrlResult> {
  const { db, storage, actor, familyId, mediaId, variant } = params;
  const now = params.now ?? new Date();
  if (!isUuid(familyId) || !isUuid(mediaId)) throw notFoundOrNoAccessError();
  await requireActiveFamilyMembership(db, actor, familyId);

  const media = await db.media.findFirst({
    where: { id: mediaId, familyId },
  });
  if (!media) throw notFoundOrNoAccessError();
  if (media.visibility === "hidden") throw notFoundOrNoAccessError();
  if (media.status !== "ready") throw sourceNotReadyError();
  if (media.consentHold) throw consentHoldError();

  const kind = resolveVariantKind(variant);
  if (!isVariantAllowedForMediaType(media.type, kind)) {
    throw validationFailedError(
      [{ field: "variant", code: "INVALID_VARIANT_FOR_MEDIA_TYPE" }],
      "variant ไม่ถูกต้องสำหรับชนิดสื่อนี้",
    );
  }
  const variantRow = await db.mediaVariant.findUnique({
    where: { mediaId_kind: { mediaId: media.id, kind } },
  });
  if (!variantRow) throw sourceNotReadyError();

  try {
    const signed = await storage.createPresignedDownloadUrl({
      key: variantRow.storageKey,
      expiresInSeconds: MEDIA_ACCESS_URL_POLICY.defaultTtlSeconds,
      cacheControl: MEDIA_ACCESS_URL_POLICY.cacheControl,
      now,
    });
    return { url: signed.url, expiresAt: signed.expiresAt.toISOString() };
  } catch {
    throw serviceUnavailableError();
  }
}
