import type { BoardObject, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { BOARD_OBJECT_AUDIT_ACTIONS, BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";
import type {
  BoardObjectView,
  DeleteBoardObjectInput,
  SetBoardObjectLayerInput,
} from "@/domain/schemas/board-object";
import type { DeletedBoardObjectSnapshot } from "@/domain/schemas/board-object-restore";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import type { DbClient } from "@/server/families/family-access";
import {
  notFoundOrNoAccessError,
  objectLockedError,
  revisionConflictError,
} from "@/server/http/api-errors";
import { enqueueBoardRoomOutboxEvent } from "@/server/realtime/board-room-outbox";
import { assertBoardActive, boardActorRoleSummary } from "./board-access";
import { requireManagedBoardObject } from "./board-object-access";
import { loadBoardObjectViews } from "./board-object-projection";

type BoardObjectTransaction = Prisma.TransactionClient;

async function loadBoardObjectViewOrThrow(params: {
  db: DbClient;
  familyId: string;
  boardId: string;
  objectId: string;
  viewerUserId: string;
}): Promise<BoardObjectView> {
  const views = await loadBoardObjectViews({
    db: params.db,
    familyId: params.familyId,
    boardId: params.boardId,
    viewerUserId: params.viewerUserId,
    objectIds: [params.objectId],
  });
  const view = views[0];
  if (!view) throw notFoundOrNoAccessError();
  return view;
}

async function renumberLayersForBoundary(params: {
  tx: BoardObjectTransaction;
  boardId: string;
  target: Pick<BoardObject, "id">;
  position: "front" | "back";
}): Promise<number> {
  const { tx, boardId, target, position } = params;
  const all = await tx.boardObject.findMany({
    where: { boardId },
    orderBy: [{ layer: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const ordered = all.map((item) => item.id).filter((id) => id !== target.id);
  if (position === "front") ordered.push(target.id);
  else ordered.unshift(target.id);
  for (let index = 0; index < ordered.length; index += 1) {
    const id = ordered[index];
    if (id !== target.id) {
      await tx.boardObject.update({ where: { id }, data: { layer: index } });
    }
  }
  return position === "front" ? ordered.length - 1 : 0;
}

async function nextLayerForPosition(params: {
  tx: BoardObjectTransaction;
  boardId: string;
  object: Pick<BoardObject, "id" | "layer">;
  position: "front" | "back";
}): Promise<number> {
  const { tx, boardId, object, position } = params;
  const [aggregate, count] = await Promise.all([
    tx.boardObject.aggregate({
      where: { boardId },
      _max: { layer: true },
      _min: { layer: true },
    }),
    tx.boardObject.count({ where: { boardId } }),
  ]);
  if (count <= 1) return object.layer;
  const candidate =
    position === "front" ? (aggregate._max.layer ?? -1) + 1 : (aggregate._min.layer ?? 0) - 1;
  if (
    candidate > BOARD_OBJECT_LIMITS.layerSafeMax ||
    candidate < BOARD_OBJECT_LIMITS.layerSafeMin
  ) {
    return renumberLayersForBoundary({ tx, boardId, target: object, position });
  }
  return candidate;
}

/**
 * Permanently removes one Board object. Object creator, board creator, or a
 * board.manage_all holder may delete; locked objects must be unlocked first.
 * The image MediaReference is removed but the shared Media file is untouched.
 */
export async function deleteBoardObject(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  input: DeleteBoardObjectInput;
  requestId: string;
}): Promise<DeletedBoardObjectSnapshot> {
  const { db, actor, familyId, boardId, objectId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
      object,
    } = await requireManagedBoardObject({
      db: tx,
      actor,
      familyId,
      boardId,
      objectId,
    });
    assertBoardActive(board);
    if (object.locked) throw objectLockedError();
    if (object.revision !== input.expectedObjectRevision) {
      throw revisionConflictError();
    }
    const reactions = await tx.boardObjectReaction.findMany({
      where: { objectId: object.id },
      select: { userId: true, reaction: true, createdAt: true },
      orderBy: [{ createdAt: "asc" }, { userId: "asc" }],
    });
    const payloadRecord =
      object.payload !== null &&
      typeof object.payload === "object" &&
      !Array.isArray(object.payload)
        ? (object.payload as Record<string, unknown>)
        : {};
    const snapshot: DeletedBoardObjectSnapshot = {
      familyId,
      boardId,
      object: {
        id: object.id,
        creatorUserId: object.creatorUserId,
        type: object.type,
        x: object.x,
        y: object.y,
        width: object.width,
        height: object.height,
        rotation: object.rotation,
        layer: object.layer,
        locked: object.locked,
        payload: payloadRecord,
        mediaId: object.mediaId,
        memberId: object.memberId,
        revision: object.revision,
        createdAt: object.createdAt.toISOString(),
      },
      reactions: reactions.map((reaction) => ({
        userId: reaction.userId,
        reaction: reaction.reaction,
        createdAt: reaction.createdAt.toISOString(),
      })),
    };
    if (object.type === "image") {
      await tx.mediaReference.deleteMany({
        where: { ownerType: "board_object_image", ownerId: object.id },
      });
    }
    await tx.boardObject.delete({ where: { id: object.id } });
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.delete,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board_object",
      targetId: object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        type: object.type,
        layer: object.layer,
        objectRevision: object.revision,
        hadImageReference: object.type === "image",
      },
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "object_deleted",
      payload: { objectId },
      failTransactionOnError: true,
    });
    return snapshot;
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Moves one object to the visual front (highest layer) or back (lowest
 * layer). One object per command; locked objects must be unlocked first.
 */
export async function setBoardObjectLayer(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  input: SetBoardObjectLayerInput;
  requestId: string;
}): Promise<BoardObjectView> {
  const { db, actor, familyId, boardId, objectId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
      object,
    } = await requireManagedBoardObject({
      db: tx,
      actor,
      familyId,
      boardId,
      objectId,
    });
    assertBoardActive(board);
    if (object.locked) throw objectLockedError();
    if (object.revision !== input.expectedObjectRevision) {
      throw revisionConflictError();
    }
    const nextLayer = await nextLayerForPosition({
      tx,
      boardId,
      object,
      position: input.position,
    });
    const updated = await tx.boardObject.update({
      where: { id: object.id },
      data: { layer: nextLayer, revision: { increment: 1 } },
      select: { revision: true, layer: true },
    });
    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.layer,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board_object",
      targetId: object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        position: input.position,
        layerBefore: object.layer,
        layerAfter: updated.layer,
        objectRevisionBefore: object.revision,
        objectRevisionAfter: updated.revision,
      },
    });
    const layerView = await loadBoardObjectViewOrThrow({
      db: tx,
      familyId,
      boardId,
      objectId,
      viewerUserId: actor.id,
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "object_updated",
      payload: { object: layerView },
      failTransactionOnError: true,
    });
    return layerView;
  }, DB_TRANSACTION_OPTIONS);
}
