import type { PrismaClient, User } from "@/generated/prisma/client";
import { MEMORY_AUDIT_ACTIONS } from "@/domain/constants/memories";
import type {
  MemoryLikeInfoView,
  MemoryLikerView,
  MemoryLikeStateView,
} from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import { memoryArchivedError, notFoundOrNoAccessError } from "@/server/http/api-errors";
import { getMemoryAudienceContext } from "./memory-access";

export type MemoryLikeAudience = {
  audienceType: "family" | "group";
  audienceGroupId: string | null;
};

export type MemoryLikeTarget = MemoryLikeAudience & {
  memoryId: string;
};

type RawLike = { userId: string; createdAt: Date };

type LikeUserRow = {
  username: string | null;
  displayUsername: string | null;
  status: string;
};

function roleSummary(membership: { roles: readonly string[] }): string {
  return membership.roles[0] ?? "family_member";
}

/**
 * Pure visibility projection for likes: only active Users with a current
 * Family membership (and, for group-audience memories, current membership in
 * that exact Group) are counted or named. Likes from people who lost access
 * stay stored but are hidden until they regain access.
 */
export function filterVisibleMemoryLikers(params: {
  likes: ReadonlyArray<RawLike>;
  users: ReadonlyMap<string, LikeUserRow>;
  familyMemberUserIds: ReadonlySet<string>;
  groupMemberUserIds: ReadonlySet<string>;
  audienceType: "family" | "group";
  viewerUserId: string;
}): MemoryLikeInfoView & { likedBy: MemoryLikerView[] } {
  const { likes, users, familyMemberUserIds, groupMemberUserIds, audienceType, viewerUserId } =
    params;
  const visible = likes
    .filter((like) => {
      if (!familyMemberUserIds.has(like.userId)) return false;
      if (audienceType === "group" && !groupMemberUserIds.has(like.userId)) return false;
      return users.get(like.userId)?.status === "active";
    })
    .sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.userId.localeCompare(b.userId),
    );
  const likedBy = visible.map((like) => {
    const user = users.get(like.userId);
    return {
      userId: like.userId,
      username: user?.username ?? user?.displayUsername ?? "ผู้ใช้",
    };
  });
  return {
    count: likedBy.length,
    likedByViewer: visible.some((like) => like.userId === viewerUserId),
    likedBy,
  };
}

async function loadMemoryLikeSnapshots(params: {
  db: DbClient;
  familyId: string;
  targets: ReadonlyArray<MemoryLikeTarget>;
  viewerUserId: string;
}): Promise<Map<string, MemoryLikeInfoView & { likedBy: MemoryLikerView[] }>> {
  const { db, familyId, targets, viewerUserId } = params;
  const uniqueTargets = new Map<string, MemoryLikeTarget>();
  for (const target of targets) {
    if (!uniqueTargets.has(target.memoryId)) uniqueTargets.set(target.memoryId, target);
  }
  const memoryIds = [...uniqueTargets.keys()];
  const snapshots = new Map<string, MemoryLikeInfoView & { likedBy: MemoryLikerView[] }>();
  if (memoryIds.length === 0) return snapshots;

  const likes = await db.memoryLike.findMany({
    where: { memoryId: { in: memoryIds } },
    select: { memoryId: true, userId: true, createdAt: true },
    orderBy: [{ createdAt: "asc" }, { userId: "asc" }],
  });
  if (likes.length === 0) {
    for (const memoryId of memoryIds) {
      snapshots.set(memoryId, { count: 0, likedByViewer: false, likedBy: [] });
    }
    return snapshots;
  }

  const likerIds = [...new Set(likes.map((like) => like.userId))];
  const [users, memberships] = await Promise.all([
    db.user.findMany({
      where: { id: { in: likerIds } },
      select: { id: true, username: true, displayUsername: true, status: true },
    }),
    db.membership.findMany({
      where: { familyId, userId: { in: likerIds } },
      select: { userId: true },
    }),
  ]);
  const groupIds = [
    ...new Set(
      [...uniqueTargets.values()]
        .filter((target) => target.audienceType === "group" && target.audienceGroupId)
        .map((target) => target.audienceGroupId as string),
    ),
  ];
  const groupMemberships =
    groupIds.length > 0
      ? await db.groupMembership.findMany({
          where: { userId: { in: likerIds }, groupId: { in: groupIds } },
          select: { groupId: true, userId: true },
        })
      : [];

  const userMap = new Map(users.map((user) => [user.id, user]));
  const familyMemberUserIds = new Set(memberships.map((membership) => membership.userId));
  const groupMemberIdsByGroup = new Map<string, Set<string>>();
  for (const membership of groupMemberships) {
    let ids = groupMemberIdsByGroup.get(membership.groupId);
    if (!ids) {
      ids = new Set<string>();
      groupMemberIdsByGroup.set(membership.groupId, ids);
    }
    ids.add(membership.userId);
  }
  const likesByMemory = new Map<string, RawLike[]>();
  for (const like of likes) {
    const bucket = likesByMemory.get(like.memoryId);
    if (bucket) bucket.push({ userId: like.userId, createdAt: like.createdAt });
    else likesByMemory.set(like.memoryId, [{ userId: like.userId, createdAt: like.createdAt }]);
  }
  for (const [memoryId, target] of uniqueTargets) {
    snapshots.set(
      memoryId,
      filterVisibleMemoryLikers({
        likes: likesByMemory.get(memoryId) ?? [],
        users: userMap,
        familyMemberUserIds,
        groupMemberUserIds:
          target.audienceType === "group" && target.audienceGroupId
            ? (groupMemberIdsByGroup.get(target.audienceGroupId) ?? new Set<string>())
            : new Set<string>(),
        audienceType: target.audienceType,
        viewerUserId,
      }),
    );
  }
  return snapshots;
}

export async function loadMemoryLikeState(params: {
  db: DbClient;
  memoryId: string;
  familyId: string;
  audienceType: "family" | "group";
  audienceGroupId: string | null;
  viewerUserId: string;
}): Promise<MemoryLikeStateView> {
  const snapshots = await loadMemoryLikeSnapshots({
    db: params.db,
    familyId: params.familyId,
    targets: [
      {
        memoryId: params.memoryId,
        audienceType: params.audienceType,
        audienceGroupId: params.audienceGroupId,
      },
    ],
    viewerUserId: params.viewerUserId,
  });
  const snapshot = snapshots.get(params.memoryId) ?? {
    count: 0,
    likedByViewer: false,
    likedBy: [],
  };
  return {
    memoryId: params.memoryId,
    count: snapshot.count,
    likedByViewer: snapshot.likedByViewer,
    likedBy: snapshot.likedBy,
  };
}

export async function loadMemoryLikeInfoMap(params: {
  db: DbClient;
  familyId: string;
  targets: ReadonlyArray<MemoryLikeTarget>;
  viewerUserId: string;
}): Promise<Map<string, MemoryLikeInfoView>> {
  const snapshots = await loadMemoryLikeSnapshots(params);
  const result = new Map<string, MemoryLikeInfoView>();
  for (const [memoryId, snapshot] of snapshots) {
    result.set(memoryId, { count: snapshot.count, likedByViewer: snapshot.likedByViewer });
  }
  return result;
}

async function requireLiveLikeTarget(params: {
  tx: DbClient;
  actor: User;
  familyId: string;
  memoryId: string;
}) {
  const { tx, actor, familyId, memoryId } = params;
  const access = await requireActiveFamilyMembership(tx, actor, familyId);
  const memory = await tx.memory.findFirst({
    where: { id: memoryId, familyId },
    include: {
      publishedEdition: {
        select: { audienceType: true, audienceGroupId: true },
      },
    },
  });
  if (!memory) throw notFoundOrNoAccessError();
  const edition = memory.publishedEdition;
  const context = await getMemoryAudienceContext({
    db: tx,
    membership: access.membership,
    memory,
    edition,
    actorUserId: access.actor.id,
  });
  const liveVisible =
    edition !== null &&
    context.inLiveAudience &&
    (memory.status === "published" ||
      (memory.status === "archived" && memory.archivedFromStatus === "published"));
  if (!liveVisible || !edition) throw notFoundOrNoAccessError();
  if (memory.status === "archived") throw memoryArchivedError();
  return { access, memory, edition };
}

export async function likeMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  requestId: string;
}): Promise<MemoryLikeStateView> {
  const { db, actor, familyId, memoryId, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const { access, memory, edition } = await requireLiveLikeTarget({
      tx,
      actor,
      familyId,
      memoryId,
    });
    const existing = await tx.memoryLike.findUnique({
      where: { memoryId_userId: { memoryId: memory.id, userId: access.actor.id } },
      select: { id: true },
    });
    if (!existing) {
      await tx.memoryLike.create({
        data: { memoryId: memory.id, userId: access.actor.id },
      });
      const likeCount = await tx.memoryLike.count({ where: { memoryId: memory.id } });
      await writeAuditEvent(tx, {
        action: MEMORY_AUDIT_ACTIONS.memoryLike,
        actorUserId: access.actor.id,
        actorRoleSummary: roleSummary(access.membership),
        familyId,
        targetType: "memory",
        targetId: memory.id,
        outcome: "success",
        requestId,
        changeSummary: { likeCountAfter: likeCount },
      });
    }
    return loadMemoryLikeState({
      db: tx,
      memoryId: memory.id,
      familyId,
      audienceType: edition.audienceType,
      audienceGroupId: edition.audienceGroupId,
      viewerUserId: access.actor.id,
    });
  }, DB_TRANSACTION_OPTIONS);
}

export async function unlikeMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  requestId: string;
}): Promise<MemoryLikeStateView> {
  const { db, actor, familyId, memoryId, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const { access, memory, edition } = await requireLiveLikeTarget({
      tx,
      actor,
      familyId,
      memoryId,
    });
    const removed = await tx.memoryLike.deleteMany({
      where: { memoryId: memory.id, userId: access.actor.id },
    });
    if (removed.count > 0) {
      const likeCount = await tx.memoryLike.count({ where: { memoryId: memory.id } });
      await writeAuditEvent(tx, {
        action: MEMORY_AUDIT_ACTIONS.memoryUnlike,
        actorUserId: access.actor.id,
        actorRoleSummary: roleSummary(access.membership),
        familyId,
        targetType: "memory",
        targetId: memory.id,
        outcome: "success",
        requestId,
        changeSummary: { likeCountAfter: likeCount },
      });
    }
    return loadMemoryLikeState({
      db: tx,
      memoryId: memory.id,
      familyId,
      audienceType: edition.audienceType,
      audienceGroupId: edition.audienceGroupId,
      viewerUserId: access.actor.id,
    });
  }, DB_TRANSACTION_OPTIONS);
}
