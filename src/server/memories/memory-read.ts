import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEMORY_LIST_PAGE } from "@/domain/constants/memories";
import type { LifeBookMemoryCandidate } from "@/domain/life-book/life-book-order";
import { z } from "zod";
import {
  toMemoryAudienceView,
  toMemoryEventDateView,
  type ListMemoriesQuery,
  type MemoryDetailView,
  type MemoryLikeStateView,
  type MemoryListPageData,
  type MemoryListSummaryView,
  type MemoryPublishedEditionView,
} from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { decodeSignedCursor, encodeSignedCursor } from "@/server/http/signed-cursor";
import { getMemoryAudienceContext } from "./memory-access";
import { loadMemoryLikeInfoMap, loadMemoryLikeState } from "./memory-likes";
import { memoryWithScenesInclude, projectMemoryWithScenes } from "./memories";
import {
  loadMemoryMediaMap,
  projectMemoryMedia,
  projectPublishedEditionView,
  resolvePublishedCoverMediaId,
} from "./memory-published-view";

const memoryListCursorSchema = z
  .object({
    publishedAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
    memoryId: z.string().uuid(),
  })
  .strict();

function toLifeBookEventDate(edition: {
  eventPrecision: "unknown" | "year" | "month" | "day";
  eventYear: number | null;
  eventMonth: number | null;
  eventDay: number | null;
}): LifeBookMemoryCandidate["eventDate"] {
  if (edition.eventPrecision === "year" && edition.eventYear !== null) {
    return {
      precision: "year",
      eventYear: edition.eventYear,
      eventMonth: null,
      eventDay: null,
    };
  }
  if (
    edition.eventPrecision === "month" &&
    edition.eventYear !== null &&
    edition.eventMonth !== null
  ) {
    return {
      precision: "month",
      eventYear: edition.eventYear,
      eventMonth: edition.eventMonth,
      eventDay: null,
    };
  }
  if (
    edition.eventPrecision === "day" &&
    edition.eventYear !== null &&
    edition.eventMonth !== null &&
    edition.eventDay !== null
  ) {
    return {
      precision: "day",
      eventYear: edition.eventYear,
      eventMonth: edition.eventMonth,
      eventDay: edition.eventDay,
    };
  }
  return { precision: "unknown", eventYear: null, eventMonth: null, eventDay: null };
}

async function loadActiveMemberIdSet(params: {
  db: Pick<PrismaClient, "member">;
  familyId: string;
  memberIds: ReadonlyArray<string>;
}): Promise<Set<string>> {
  const ids = [...new Set(params.memberIds)];
  if (ids.length === 0) return new Set();
  const rows = await params.db.member.findMany({
    where: { id: { in: ids }, familyId: params.familyId, deletedAt: null },
    select: { id: true },
  });
  return new Set(rows.map((row) => row.id));
}

async function loadVisibleGroupIds(
  db: PrismaClient,
  familyId: string,
  userId: string,
): Promise<string[]> {
  const rows = await db.groupMembership.findMany({
    where: { userId, group: { familyId } },
    select: { groupId: true },
  });
  return rows.map((row) => row.groupId);
}

function editionAudienceWhere(
  visibleGroupIds: readonly string[],
): Prisma.MemoryPublishedEditionWhereInput {
  const audience: Prisma.MemoryPublishedEditionWhereInput[] = [{ audienceType: "family" }];
  if (visibleGroupIds.length > 0) {
    audience.push({
      audienceType: "group",
      audienceGroupId: { in: [...visibleGroupIds] },
    });
  }
  return { OR: audience };
}

/**
 * Actor-scoped Memory detail view. Draft fields are visible only to the
 * creator or a Family Owner inside the draft audience scope; the published
 * edition is visible only when it is live (published, or archived from a
 * published state) and only to the current live audience (no FO group bypass).
 */
export async function getMemoryDetail(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<MemoryDetailView> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({
    where: { id: memoryId, familyId },
    include: {
      ...memoryWithScenesInclude,
      publishedEdition: {
        include: {
          scenes: {
            select: { id: true, position: true, mediaId: true, text: true },
            orderBy: [{ position: "asc" }, { id: "asc" }],
          },
        },
      },
    },
  });
  if (!memory) throw notFoundOrNoAccessError();
  const context = await getMemoryAudienceContext({
    db,
    membership: access.membership,
    memory,
    edition: memory.publishedEdition,
    actorUserId: access.actor.id,
  });
  const draftVisible = context.canManageDraft;
  const edition = memory.publishedEdition;
  const publishedVisible =
    edition !== null &&
    context.inLiveAudience &&
    (memory.status === "published" ||
      (memory.status === "archived" && memory.archivedFromStatus === "published"));
  if (!draftVisible && !publishedVisible) throw notFoundOrNoAccessError();

  let published: MemoryPublishedEditionView | null = null;
  let likes: MemoryLikeStateView | null = null;
  if (publishedVisible && edition) {
    const mediaById = await loadMemoryMediaMap({
      db,
      familyId,
      mediaIds: [edition.coverMediaId, ...edition.scenes.map((scene) => scene.mediaId)],
    });
    const activeTagMemberIds = await loadActiveMemberIdSet({
      db,
      familyId,
      memberIds: edition.tagMemberIds,
    });
    published = projectPublishedEditionView({
      edition,
      memory,
      mediaById,
      activeTagMemberIds,
    });
    likes = await loadMemoryLikeState({
      db,
      memoryId: memory.id,
      familyId,
      audienceType: edition.audienceType,
      audienceGroupId: edition.audienceGroupId,
      viewerUserId: access.actor.id,
    });
  }
  return {
    memoryId: memory.id,
    familyId: memory.familyId,
    creatorUserId: memory.creatorUserId,
    status: memory.status as MemoryDetailView["status"],
    draftRevision: memory.draftRevision,
    publishedRevision: memory.publishedRevision,
    statusRevision: memory.statusRevision,
    draft: draftVisible ? projectMemoryWithScenes(memory) : null,
    published,
    likes,
  };
}

/** Lists currently visible published/archived Memories with a signed cursor. */
export async function listMemories(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListMemoriesQuery;
}): Promise<MemoryListPageData> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const limit = query.limit ?? MEMORY_LIST_PAGE.defaultLimit;
  const cursorScope = `memories-list:${access.actor.id}:${familyId}:${query.status ?? "all"}`;
  const cursor = query.cursor
    ? decodeSignedCursor(cursorScope, query.cursor, memoryListCursorSchema)
    : null;
  const visibleGroupIds = await loadVisibleGroupIds(db, familyId, access.actor.id);

  const memoryStatusWhere: Prisma.MemoryWhereInput =
    query.status === "published"
      ? { status: "published" }
      : query.status === "archived"
        ? { status: "archived", archivedFromStatus: "published" }
        : {
            OR: [{ status: "published" }, { status: "archived", archivedFromStatus: "published" }],
          };
  const where: Prisma.MemoryPublishedEditionWhereInput = {
    AND: [
      editionAudienceWhere(visibleGroupIds),
      { memory: { familyId, ...memoryStatusWhere } },
      ...(cursor
        ? [
            {
              OR: [
                { publishedAt: { lt: new Date(cursor.publishedAt) } },
                {
                  publishedAt: new Date(cursor.publishedAt),
                  memoryId: { lt: cursor.memoryId },
                },
              ],
            },
          ]
        : []),
    ],
  };
  const rows = await db.memoryPublishedEdition.findMany({
    where,
    orderBy: [{ publishedAt: "desc" }, { memoryId: "desc" }],
    take: limit + 1,
    include: {
      scenes: {
        select: { id: true, position: true, mediaId: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
      },
      memory: {
        select: {
          id: true,
          creatorUserId: true,
          status: true,
          statusRevision: true,
          createdAt: true,
        },
      },
    },
  });
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const activeTagMemberIds = await loadActiveMemberIdSet({
    db,
    familyId,
    memberIds: pageRows.flatMap((row) => row.tagMemberIds),
  });
  const coverIds = pageRows.map((row) => resolvePublishedCoverMediaId(row, row.scenes));
  const mediaById = await loadMemoryMediaMap({ db, familyId, mediaIds: coverIds });
  const likeInfoByMemoryId = await loadMemoryLikeInfoMap({
    db,
    familyId,
    targets: pageRows.map((row) => ({
      memoryId: row.memoryId,
      audienceType: row.audienceType,
      audienceGroupId: row.audienceGroupId,
    })),
    viewerUserId: access.actor.id,
  });
  const items: MemoryListSummaryView[] = pageRows.map((row) => {
    const coverId = resolvePublishedCoverMediaId(row, row.scenes);
    return {
      memoryId: row.memoryId,
      creatorUserId: row.memory.creatorUserId,
      title: row.title,
      description: row.description,
      eventDate: toMemoryEventDateView(row),
      category: row.category as MemoryListSummaryView["category"],
      theme: row.theme as MemoryListSummaryView["theme"],
      format: row.format as MemoryListSummaryView["format"],
      audience: toMemoryAudienceView(row),
      coverMedia: coverId ? projectMemoryMedia(mediaById.get(coverId), familyId) : null,
      sceneCount: row.scenes.length,
      tagMemberIds: [...row.tagMemberIds]
        .filter((memberId) => activeTagMemberIds.has(memberId))
        .sort(),
      likeInfo: likeInfoByMemoryId.get(row.memoryId) ?? { count: 0, likedByViewer: false },
      status: row.memory.status === "archived" ? "archived" : "published",
      publishedRevision: row.publishedRevision,
      statusRevision: row.memory.statusRevision,
      archived: row.memory.status === "archived",
      publishedAt: row.publishedAt.toISOString(),
      createdAt: row.memory.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  });
  const last = pageRows[pageRows.length - 1];
  return {
    items,
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeSignedCursor(cursorScope, {
              publishedAt: last.publishedAt.toISOString(),
              memoryId: last.memoryId,
            })
          : null,
      hasMore,
    },
  };
}

/**
 * Life Book resolver: published (or published+archived) editions tagged with
 * this Member whose live audience includes the current active viewer. Drafts,
 * unpublished editions, and draft-only archived items are never returned.
 */
export async function resolveMemoryLifeBookMemories(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<LifeBookMemoryCandidate[]> {
  const { db, actor, familyId, memberId } = params;
  if (!isUuid(familyId) || !isUuid(memberId) || actor.status !== "active") return [];
  const membership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: actor.id } },
    select: { id: true },
  });
  if (!membership) return [];
  const visibleGroupIds = await loadVisibleGroupIds(db, familyId, actor.id);
  const editions = await db.memoryPublishedEdition.findMany({
    where: {
      tagMemberIds: { has: memberId },
      AND: [
        editionAudienceWhere(visibleGroupIds),
        {
          memory: {
            familyId,
            OR: [{ status: "published" }, { status: "archived", archivedFromStatus: "published" }],
          },
        },
      ],
    },
    select: {
      memoryId: true,
      title: true,
      eventPrecision: true,
      eventYear: true,
      eventMonth: true,
      eventDay: true,
      coverMediaId: true,
      audienceType: true,
      audienceGroupId: true,
      scenes: {
        select: { id: true, position: true, mediaId: true },
        orderBy: [{ position: "asc" }, { id: "asc" }],
      },
      memory: { select: { id: true, status: true, createdAt: true } },
    },
  });
  const coverIds = editions.map((edition) => resolvePublishedCoverMediaId(edition, edition.scenes));
  const mediaById = await loadMemoryMediaMap({ db, familyId, mediaIds: coverIds });
  const likeInfoByMemoryId = await loadMemoryLikeInfoMap({
    db,
    familyId,
    targets: editions.map((edition) => ({
      memoryId: edition.memoryId,
      audienceType: edition.audienceType,
      audienceGroupId: edition.audienceGroupId,
    })),
    viewerUserId: actor.id,
  });
  return editions.map((edition) => {
    const coverId = resolvePublishedCoverMediaId(edition, edition.scenes);
    const projection = coverId ? projectMemoryMedia(mediaById.get(coverId), familyId) : null;
    return {
      memoryId: edition.memoryId,
      title: edition.title,
      eventDate: toLifeBookEventDate(edition),
      coverMedia: projection
        ? {
            mediaId: projection.mediaId,
            placeholder: projection.placeholder,
            reason: projection.reason,
          }
        : null,
      archived: edition.memory.status === "archived",
      likeInfo: likeInfoByMemoryId.get(edition.memoryId) ?? { count: 0, likedByViewer: false },
      createdAt: edition.memory.createdAt,
    };
  });
}
