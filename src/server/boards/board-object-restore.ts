import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import {
  BOARD_OBJECT_AUDIT_ACTIONS,
  BOARD_STICKER_ASPECT_RATIOS,
  type BoardStickerAssetId,
} from "@/domain/constants/board-objects";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  isBoardObjectAspectCompatible,
  isBoardObjectTransformWithinSheet,
} from "@/domain/boards/board-object-geometry";
import type { BoardObjectView } from "@/domain/schemas/board-object";
import {
  deletedBoardObjectSnapshotSchema,
  type DeletedBoardObjectSnapshot,
  type RestoreDeletedBoardObjectInput,
} from "@/domain/schemas/board-object-restore";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
} from "@/server/http/api-errors";
import { enqueueBoardRoomOutboxEvent } from "@/server/realtime/board-room-outbox";
import { assertBoardActive, boardActorRoleSummary, loadBoardOrThrow } from "./board-access";
import { canManageBoardObject } from "./board-object-access";
import { BOARD_OBJECT_IMAGE_REFERENCE_SLOT } from "./board-objects";
import { loadBoardObjectViews } from "./board-object-projection";

function resolveStickerAspectRatio(payload: Record<string, unknown>): number {
  const assetId = payload.stickerAssetId;
  if (typeof assetId !== "string" || !(assetId in BOARD_STICKER_ASPECT_RATIOS)) {
    throw revisionConflictError();
  }
  return BOARD_STICKER_ASPECT_RATIOS[assetId as BoardStickerAssetId];
}

/**
 * Recreates an object from the server-generated snapshot stored with the
 * actor's DELETE idempotency record (same K1 window). Only the actor who
 * deleted the object can undo that delete, current access/board state is
 * re-checked, and creator credit, reactions, layer and MediaReference are
 * restored. Not a general trash/restore surface.
 */
export async function restoreDeletedBoardObject(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: RestoreDeletedBoardObjectInput;
  requestId: string;
}): Promise<BoardObjectView> {
  const { db, actor, familyId, boardId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const board = await loadBoardOrThrow(tx, familyId, boardId);
    assertBoardActive(board);

    const deleteRecord = await tx.idempotencyRecord.findFirst({
      where: {
        actorScope: `user:${access.actor.id}`,
        action: IDEMPOTENCY_ACTIONS.boardObjectDelete,
        resultResourceId: input.objectId,
        state: "completed",
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      select: { resultJson: true },
    });
    if (!deleteRecord) throw revisionConflictError();
    const parsedSnapshot = deletedBoardObjectSnapshotSchema.safeParse(deleteRecord.resultJson);
    if (!parsedSnapshot.success) throw revisionConflictError();
    const snapshot: DeletedBoardObjectSnapshot = parsedSnapshot.data;
    if (
      snapshot.familyId !== familyId ||
      snapshot.boardId !== boardId ||
      snapshot.object.id !== input.objectId
    ) {
      throw revisionConflictError();
    }

    const allowed = await canManageBoardObject({
      db: tx,
      board,
      object: { creatorUserId: snapshot.object.creatorUserId },
      actorUserId: access.actor.id,
    });
    if (!allowed) throw forbiddenError();

    const existing = await tx.boardObject.findFirst({
      where: { id: snapshot.object.id },
      select: { id: true },
    });
    if (existing) throw revisionConflictError();

    const creator = await tx.user.findUnique({
      where: { id: snapshot.object.creatorUserId },
      select: { id: true },
    });
    if (!creator) throw revisionConflictError();

    const type = snapshot.object.type;
    const nextMediaId = type === "image" ? snapshot.object.mediaId : null;
    let nextMemberId = type === "member_tag" ? snapshot.object.memberId : null;
    let aspectRatio: number | null = null;

    if (type === "image") {
      if (!nextMediaId) throw revisionConflictError();
      const media = await tx.media.findFirst({
        where: { id: nextMediaId, familyId },
        select: { id: true, width: true, height: true },
      });
      if (!media) throw revisionConflictError();
      if (media.width !== null && media.height !== null && media.width > 0 && media.height > 0) {
        aspectRatio = media.width / media.height;
      }
    } else if (type === "sticker") {
      aspectRatio = resolveStickerAspectRatio(snapshot.object.payload);
    } else if (type === "member_tag" && nextMemberId) {
      const member = await tx.member.findFirst({
        where: { id: nextMemberId, familyId },
        select: { id: true },
      });
      if (!member) nextMemberId = null;
    }

    if (
      aspectRatio !== null &&
      !isBoardObjectAspectCompatible(snapshot.object.width, snapshot.object.height, aspectRatio)
    ) {
      throw revisionConflictError();
    }
    if (
      !isBoardObjectTransformWithinSheet(
        {
          x: snapshot.object.x,
          y: snapshot.object.y,
          width: snapshot.object.width,
          height: snapshot.object.height,
          rotation: snapshot.object.rotation,
        },
        { width: board.sheetWidth, height: board.sheetHeight },
      )
    ) {
      throw revisionConflictError();
    }

    const restoredRevision = snapshot.object.revision + 1;
    await tx.boardObject.create({
      data: {
        id: snapshot.object.id,
        boardId,
        creatorUserId: snapshot.object.creatorUserId,
        type,
        x: snapshot.object.x,
        y: snapshot.object.y,
        width: snapshot.object.width,
        height: snapshot.object.height,
        rotation: snapshot.object.rotation,
        layer: snapshot.object.layer,
        locked: snapshot.object.locked,
        payload: snapshot.object.payload as Prisma.InputJsonValue,
        mediaId: nextMediaId,
        memberId: nextMemberId,
        revision: restoredRevision,
        createdAt: new Date(snapshot.object.createdAt),
      },
    });

    if (type === "image" && nextMediaId) {
      await tx.mediaReference.create({
        data: {
          mediaId: nextMediaId,
          ownerType: "board_object_image",
          ownerId: snapshot.object.id,
          slotKey: BOARD_OBJECT_IMAGE_REFERENCE_SLOT,
        },
      });
    }

    let restoredReactionCount = 0;
    if (snapshot.reactions.length > 0) {
      const userIds = [...new Set(snapshot.reactions.map((reaction) => reaction.userId))];
      const users = await tx.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true },
      });
      const knownUserIds = new Set(users.map((user) => user.id));
      const reactionRows = snapshot.reactions.filter((reaction) =>
        knownUserIds.has(reaction.userId),
      );
      if (reactionRows.length > 0) {
        await tx.boardObjectReaction.createMany({
          data: reactionRows.map((reaction) => ({
            objectId: snapshot.object.id,
            userId: reaction.userId,
            reaction: reaction.reaction,
            createdAt: new Date(reaction.createdAt),
          })),
        });
        restoredReactionCount = reactionRows.length;
      }
    }

    await writeAuditEvent(tx, {
      action: BOARD_OBJECT_AUDIT_ACTIONS.restore,
      actorUserId: access.actor.id,
      actorRoleSummary: boardActorRoleSummary(access.membership),
      familyId,
      targetType: "board_object",
      targetId: snapshot.object.id,
      outcome: "success",
      requestId,
      changeSummary: {
        type,
        layer: snapshot.object.layer,
        objectRevisionBefore: snapshot.object.revision,
        objectRevisionAfter: restoredRevision,
        restoredReactionCount,
        hadImageReference: type === "image" && nextMediaId !== null,
      },
    });

    const views = await loadBoardObjectViews({
      db: tx,
      familyId,
      boardId,
      viewerUserId: access.actor.id,
      objectIds: [snapshot.object.id],
    });
    const restoredView = views[0];
    if (!restoredView) throw notFoundOrNoAccessError();
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "object_created",
      payload: { object: restoredView },
      failTransactionOnError: true,
    });
    return restoredView;
  }, DB_TRANSACTION_OPTIONS);
}
