import type {
  Media,
  Memory,
  MemoryPublishedEdition,
  MemoryPublishedScene,
  PrismaClient,
} from "@/generated/prisma/client";
import {
  toMemoryAudienceView,
  toMemoryEventDateView,
  type MemoryMediaProjectionView,
  type MemoryPublishedEditionView,
  type MemoryPublishedSceneView,
} from "@/domain/schemas/memory";

export type MemoryMediaProjectionRow = Pick<
  Media,
  "id" | "familyId" | "type" | "status" | "visibility" | "consentHold"
>;

export type PublishedEditionProjectionInput = Pick<
  MemoryPublishedEdition,
  | "memoryId"
  | "publishedRevision"
  | "title"
  | "description"
  | "eventPrecision"
  | "eventYear"
  | "eventMonth"
  | "eventDay"
  | "category"
  | "theme"
  | "format"
  | "audienceType"
  | "audienceGroupId"
  | "coverMediaId"
  | "tagMemberIds"
  | "publishedAt"
  | "updatedAt"
> & {
  scenes: Array<Pick<MemoryPublishedScene, "id" | "position" | "mediaId" | "text">>;
};

/** Source-media availability projection; hidden/held/not-ready never expose IDs. */
export function projectMemoryMedia(
  row: MemoryMediaProjectionRow | null | undefined,
  familyId: string,
): MemoryMediaProjectionView {
  if (!row || row.familyId !== familyId) {
    return { mediaId: null, placeholder: true, reason: "not_ready" };
  }
  if (row.visibility === "hidden") {
    return { mediaId: null, placeholder: true, reason: "hidden" };
  }
  if (row.consentHold) {
    return { mediaId: null, placeholder: true, reason: "consent_hold" };
  }
  if (row.status !== "ready") {
    return { mediaId: null, placeholder: true, reason: "not_ready" };
  }
  return { mediaId: row.id, placeholder: false, reason: null };
}

export async function loadMemoryMediaMap(params: {
  db: Pick<PrismaClient, "media">;
  familyId: string;
  mediaIds: ReadonlyArray<string | null | undefined>;
}): Promise<Map<string, MemoryMediaProjectionRow>> {
  const ids = [
    ...new Set(
      params.mediaIds.filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];
  if (ids.length === 0) return new Map();
  const rows = await params.db.media.findMany({
    where: { id: { in: ids }, familyId: params.familyId },
    select: {
      id: true,
      familyId: true,
      type: true,
      status: true,
      visibility: true,
      consentHold: true,
    },
  });
  return new Map(rows.map((row) => [row.id, row]));
}

export function resolvePublishedCoverMediaId(
  edition: Pick<MemoryPublishedEdition, "coverMediaId">,
  scenes: ReadonlyArray<Pick<MemoryPublishedScene, "mediaId" | "position" | "id">>,
): string | null {
  if (edition.coverMediaId) return edition.coverMediaId;
  const first = [...scenes].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))[0];
  return first?.mediaId ?? null;
}

export function projectPublishedEditionView(params: {
  edition: PublishedEditionProjectionInput;
  memory: Pick<Memory, "id" | "familyId" | "creatorUserId" | "status" | "statusRevision">;
  mediaById: ReadonlyMap<string, MemoryMediaProjectionRow>;
  activeTagMemberIds?: ReadonlySet<string> | null;
}): MemoryPublishedEditionView {
  const { edition, memory, mediaById, activeTagMemberIds } = params;
  const sortedScenes = [...edition.scenes].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );
  const coverId = resolvePublishedCoverMediaId(edition, sortedScenes);
  const scenes: MemoryPublishedSceneView[] = sortedScenes.map((scene) => {
    const mediaRow = mediaById.get(scene.mediaId);
    return {
      sceneId: scene.id,
      position: scene.position,
      mediaType: mediaRow?.type ?? null,
      text: scene.text,
      media: projectMemoryMedia(mediaRow, memory.familyId),
    };
  });
  const tagMemberIds = [...edition.tagMemberIds]
    .filter((memberId) => !activeTagMemberIds || activeTagMemberIds.has(memberId))
    .sort();
  return {
    memoryId: memory.id,
    familyId: memory.familyId,
    creatorUserId: memory.creatorUserId,
    title: edition.title,
    description: edition.description,
    eventDate: toMemoryEventDateView(edition),
    category: edition.category as MemoryPublishedEditionView["category"],
    theme: edition.theme as MemoryPublishedEditionView["theme"],
    format: edition.format as MemoryPublishedEditionView["format"],
    audience: toMemoryAudienceView(edition),
    coverMedia: coverId ? projectMemoryMedia(mediaById.get(coverId), memory.familyId) : null,
    tagMemberIds,
    scenes,
    status: memory.status === "archived" ? "archived" : "published",
    publishedRevision: edition.publishedRevision,
    statusRevision: memory.statusRevision,
    archived: memory.status === "archived",
    publishedAt: edition.publishedAt.toISOString(),
    updatedAt: edition.updatedAt.toISOString(),
  };
}
