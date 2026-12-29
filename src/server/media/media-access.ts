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
import { resolveMemoryAccess } from "@/server/memories/memory-access";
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
  const context = await requireActiveFamilyMembership(db, actor, familyId);

  const media = await db.media.findFirst({
    where: { id: mediaId, familyId },
    include: { upload: { select: { contextType: true, contextId: true } } },
  });
  if (!media) throw notFoundOrNoAccessError();
  if (media.visibility === "hidden") throw notFoundOrNoAccessError();
  if (media.status !== "ready") throw sourceNotReadyError();
  if (media.consentHold) throw consentHoldError();
  if (media.upload?.contextType === "memory_draft") {
    const memory = await db.memory.findFirst({
      where: { id: media.upload.contextId, familyId },
    });
    if (!memory) throw notFoundOrNoAccessError();
    const permission = await resolveMemoryAccess({
      db,
      membership: context.membership,
      memory,
      actorUserId: context.actor.id,
    });
    if (!permission.canEditDraft) throw notFoundOrNoAccessError();
  }
  if (media.upload?.contextType === "board") {
    const board = await db.board.findFirst({
      where: { id: media.upload.contextId, familyId },
      select: { id: true },
    });
    if (!board) throw notFoundOrNoAccessError();
  }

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
