import type { BoardReaction, PrismaClient, User } from "@/generated/prisma/client";
import { BOARD_OBJECT_AUDIT_ACTIONS } from "@/domain/constants/board-objects";
import type {
  BoardObjectReactionInput,
  BoardObjectReactionPersonView,
  BoardObjectReactionStateView,
} from "@/domain/schemas/board-object";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import {
  boardArchivedError,
  notFoundOrNoAccessError,
  reactionNotAllowedError,
} from "@/server/http/api-errors";
import { enqueueBoardRoomOutboxEvent } from "@/server/realtime/board-room-outbox";
import { assertBoardActive, boardActorRoleSummary, loadBoardOrThrow } from "./board-access";
import { loadBoardObjectOrThrow } from "./board-object-access";

export type RawBoardObjectReaction = {
  objectId: string;
  userId: string;
  reaction: BoardReaction;
  createdAt: Date;
};

export type ReactionUserRow = {
  username: string | null;
  displayUsername: string | null;
  status: string;
};

function emptyReactionState(objectId: string): BoardObjectReactionStateView {
  return {
    objectId,
    viewerReaction: null,
    likeCount: 0,
    dislikeCount: 0,
    likedBy: [],
    dislikedBy: [],
  };
}

/**
 * Pure visibility projection: only reactions by active Users with a current
 * membership in the Board's Family are counted/named. Reactions from removed
 * or inactive accounts stay stored but hidden until access is restored.
 */
export function summarizeBoardObjectReactions(params: {
  objectId: string;
  reactions: readonly RawBoardObjectReaction[];
  users: ReadonlyMap<string, ReactionUserRow>;
  familyMemberUserIds: ReadonlySet<string>;
  viewerUserId: string;
}): BoardObjectReactionStateView {
  const { objectId, reactions, users, familyMemberUserIds, viewerUserId } = params;
  const visible = reactions
    .filter(
      (reaction) =>
        familyMemberUserIds.has(reaction.userId) && users.get(reaction.userId)?.status === "active",
    )
    .sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.userId.localeCompare(b.userId),
    );
  const toPerson = (reaction: RawBoardObjectReaction): BoardObjectReactionPersonView => {
    const user = users.get(reaction.userId);
    return {
      userId: reaction.userId,
      displayName: user?.username ?? user?.displayUsername ?? "ผู้ใช้",
    };
  };
  const likedBy = visible.filter((item) => item.reaction === "like").map(toPerson);
  const dislikedBy = visible.filter((item) => item.reaction === "dislike").map(toPerson);
  const viewer = visible.find((item) => item.userId === viewerUserId);
  return {
    objectId,
    viewerReaction: viewer?.reaction ?? null,
    likeCount: likedBy.length,
    dislikeCount: dislikedBy.length,
    likedBy,
    dislikedBy,
  };
}

export async function loadBoardObjectReactionStates(params: {
  db: DbClient;
  familyId: string;
  objectIds: readonly string[];
  viewerUserId: string;
}): Promise<Map<string, BoardObjectReactionStateView>> {
  const { db, familyId, objectIds, viewerUserId } = params;
  const states = new Map<string, BoardObjectReactionStateView>();
  for (const objectId of objectIds) states.set(objectId, emptyReactionState(objectId));
  if (objectIds.length === 0) return states;

  const reactions = await db.boardObjectReaction.findMany({
    where: { objectId: { in: [...objectIds] } },
    select: { objectId: true, userId: true, reaction: true, createdAt: true },
  });
  if (reactions.length === 0) return states;

  const userIds = [...new Set(reactions.map((reaction) => reaction.userId))];
  const [users, memberships] = await Promise.all([
    db.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, displayUsername: true, status: true },
    }),
    db.membership.findMany({
      where: { familyId, userId: { in: userIds } },
      select: { userId: true },
    }),
  ]);
  const userMap = new Map(users.map((user) => [user.id, user]));
  const familyMemberUserIds = new Set(memberships.map((membership) => membership.userId));
  const byObject = new Map<string, RawBoardObjectReaction[]>();
  for (const reaction of reactions) {
    const bucket = byObject.get(reaction.objectId);
    if (bucket) bucket.push(reaction);
    else byObject.set(reaction.objectId, [reaction]);
  }
  for (const objectId of objectIds) {
    states.set(
      objectId,
      summarizeBoardObjectReactions({
        objectId,
        reactions: byObject.get(objectId) ?? [],
        users: userMap,
        familyMemberUserIds,
        viewerUserId,
      }),
    );
  }
  return states;
}

async function loadStateForObject(params: {
  db: DbClient;
  familyId: string;
  objectId: string;
  viewerUserId: string;
}): Promise<BoardObjectReactionStateView> {
  const states = await loadBoardObjectReactionStates({
    db: params.db,
    familyId: params.familyId,
    objectIds: [params.objectId],
    viewerUserId: params.viewerUserId,
  });
  return states.get(params.objectId) ?? emptyReactionState(params.objectId);
}

/**
 * Sets the actor's own reaction (like/dislike) on one object. Idempotent for
 * the same value, switches on the opposite value, never counts twice, and is
 * allowed on locked non-sticker objects while the Board is active.
 */
export async function setBoardObjectReaction(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  input: BoardObjectReactionInput;
  requestId: string;
}): Promise<BoardObjectReactionStateView> {
  const { db, actor, familyId, boardId, objectId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const board = await loadBoardOrThrow(tx, familyId, boardId);
    const object = await loadBoardObjectOrThrow(tx, boardId, objectId);
    if (board.status === "archived") throw boardArchivedError();
    if (object.type === "sticker") throw reactionNotAllowedError();
    const existing = await tx.boardObjectReaction.findUnique({
      where: { objectId_userId: { objectId: object.id, userId: access.actor.id } },
      select: { reaction: true },
    });
    if (existing?.reaction === input.reaction) {
      return loadStateForObject({
        db: tx,
        familyId,
        objectId,
        viewerUserId: access.actor.id,
      });
    }
    await tx.boardObjectReaction.upsert({
      where: { objectId_userId: { objectId: object.id, userId: access.actor.id } },
      create: {
        objectId: object.id,
        userId: access.actor.id,
        reaction: input.reaction,
      },
      update: { reaction: input.reaction },
    });
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.reactionSet,
      actorUserId: access.actor.id,
      actorRoleSummary: boardActorRoleSummary(access.membership),
      familyId,
      targetType: "board_object",
      targetId: object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        reactionBefore: existing?.reaction ?? null,
        reactionAfter: input.reaction,
      },
    });
    const reactions = await loadStateForObject({
      db: tx,
      familyId,
      objectId,
      viewerUserId: access.actor.id,
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "reaction_changed",
      payload: { objectId, reactions },
      failTransactionOnError: true,
    });
    return reactions;
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Removes only the actor's own reaction. Repeated clears are idempotent and
 * do not write another audit event. Sticker reactions remain disallowed.
 */
export async function clearBoardObjectReaction(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  requestId: string;
}): Promise<BoardObjectReactionStateView> {
  const { db, actor, familyId, boardId, objectId, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const board = await loadBoardOrThrow(tx, familyId, boardId);
    const object = await loadBoardObjectOrThrow(tx, boardId, objectId);
    assertBoardActive(board);
    if (object.type === "sticker") throw reactionNotAllowedError();
    const existing = await tx.boardObjectReaction.findUnique({
      where: { objectId_userId: { objectId: object.id, userId: access.actor.id } },
      select: { reaction: true },
    });
    if (!existing) {
      return loadStateForObject({
        db: tx,
        familyId,
        objectId,
        viewerUserId: access.actor.id,
      });
    }
    await tx.boardObjectReaction.delete({
      where: { objectId_userId: { objectId: object.id, userId: access.actor.id } },
    });
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.reactionClear,
      actorUserId: access.actor.id,
      actorRoleSummary: boardActorRoleSummary(access.membership),
      familyId,
      targetType: "board_object",
      targetId: object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        reactionBefore: existing.reaction,
        reactionAfter: null,
      },
    });
    const reactions = await loadStateForObject({
      db: tx,
      familyId,
      objectId,
      viewerUserId: access.actor.id,
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "reaction_changed",
      payload: { objectId, reactions },
      failTransactionOnError: true,
    });
    return reactions;
  }, DB_TRANSACTION_OPTIONS);
}
