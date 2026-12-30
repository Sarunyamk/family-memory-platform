import type { PrismaClient, User } from "@/generated/prisma/client";
import { BOARD_AUDIT_ACTIONS } from "@/domain/constants/boards";
import type { BoardLifecycleInput, BoardView, DeleteBoardInput } from "@/domain/schemas/board";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import {
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
} from "@/server/http/api-errors";
import { enqueueBoardRoomOutboxEvent } from "@/server/realtime/board-room-outbox";
import {
  assertBoardManageReplayAccess,
  boardActorRoleSummary,
  requireManagedBoard,
} from "./board-access";
import { boardCreatorSelect, projectBoard } from "./board-projection";

/**
 * Archives a Board: all members keep read access, but metadata/sheet edits and
 * future object/reaction mutations are rejected with BOARD_ARCHIVED.
 * `confirmActiveEdits` is accepted as forward-compatible input; active edit
 * sessions do not exist until realtime/objects land in IT-013B/IT-014.
 */
export async function archiveBoard(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: BoardLifecycleInput;
  requestId: string;
}): Promise<BoardView> {
  const { db, actor, familyId, boardId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
    } = await requireManagedBoard({
      db: tx,
      actor,
      familyId,
      boardId,
    });
    if (board.status === "archived") {
      throw stateConflictError("บอร์ดนี้เก็บเข้าคลังอยู่แล้ว");
    }
    if (board.boardRevision !== input.expectedBoardRevision) {
      throw revisionConflictError();
    }
    const updated = await tx.board.update({
      where: { id: board.id },
      data: {
        status: "archived",
        archivedAt: new Date(),
        boardRevision: { increment: 1 },
      },
      include: { creator: { select: boardCreatorSelect } },
    });
    await writeAuditEvent(tx, {
      action: BOARD_AUDIT_ACTIONS.archive,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board",
      targetId: board.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fromStatus: board.status,
        toStatus: "archived",
        boardRevisionBefore: board.boardRevision,
        boardRevisionAfter: updated.boardRevision,
      },
    });
    const view = projectBoard(updated, updated.creator);
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "board_archived",
      boardRevision: view.boardRevision,
      payload: { board: view },
      failTransactionOnError: true,
    });
    return view;
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Restores an archived Board to active without changing sheet layout, content,
 * creator credit, or revisions other than bumping boardRevision.
 */
export async function unarchiveBoard(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: BoardLifecycleInput;
  requestId: string;
}): Promise<BoardView> {
  const { db, actor, familyId, boardId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
    } = await requireManagedBoard({
      db: tx,
      actor,
      familyId,
      boardId,
    });
    if (board.status !== "archived") {
      throw stateConflictError("บอร์ดนี้ไม่ได้อยู่ในคลัง");
    }
    if (board.boardRevision !== input.expectedBoardRevision) {
      throw revisionConflictError();
    }
    const updated = await tx.board.update({
      where: { id: board.id },
      data: {
        status: "active",
        archivedAt: null,
        boardRevision: { increment: 1 },
      },
      include: { creator: { select: boardCreatorSelect } },
    });
    await writeAuditEvent(tx, {
      action: BOARD_AUDIT_ACTIONS.unarchive,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board",
      targetId: board.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fromStatus: "archived",
        toStatus: "active",
        boardRevisionBefore: board.boardRevision,
        boardRevisionAfter: updated.boardRevision,
      },
    });
    const view = projectBoard(updated, updated.creator);
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "board_unarchived",
      boardRevision: view.boardRevision,
      payload: { board: view },
      failTransactionOnError: true,
    });
    return view;
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * K1 replay guard for archive/unarchive: the operation itself is K2, so this
 * re-checks current management rights before replaying an archived/unarchived
 * projection. Status is intentionally not re-validated because replay does not
 * execute the transition again.
 */
export async function assertBoardLifecycleReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<void> {
  await assertBoardManageReplayAccess(params);
}

/**
 * Permanently deletes a Board after explicit confirmation (ADR-0031). There is
 * no trash/restore. Child rows will cascade when objects/reactions arrive in
 * IT-013B; shared Media is never deleted here. Quota count is derived from
 * Board rows, so deletion returns the count in the same transaction. The
 * deletion ledger stores metadata only (no name/description text).
 */
export async function deleteBoard(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: DeleteBoardInput;
  requestId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `board:${boardId}`);
    const {
      actor: freshActor,
      membership,
      board,
    } = await requireManagedBoard({
      db: tx,
      actor,
      familyId,
      boardId,
    });
    if (board.boardRevision !== input.expectedBoardRevision) {
      throw revisionConflictError();
    }
    const objects = await tx.boardObject.findMany({
      where: { boardId: board.id },
      select: { id: true, _count: { select: { reactions: true } } },
    });
    const objectIds = objects.map((object) => object.id);
    const mediaReferencesRemoved =
      objectIds.length > 0
        ? await tx.mediaReference.deleteMany({
            where: { ownerType: "board_object_image", ownerId: { in: objectIds } },
          })
        : { count: 0 };
    const objectCount = objects.length;
    const reactionCount = objects.reduce((sum, object) => sum + object._count.reactions, 0);
    const mediaReferenceCount = mediaReferencesRemoved.count;
    await tx.board.delete({ where: { id: board.id } });
    const now = new Date();
    await tx.deletionLedger.create({
      data: {
        entityType: "board",
        entityId: board.id,
        familyId,
        actorUserId: freshActor.id,
        kind: "permanent_delete",
        occurredAt: now,
        requestId,
        metadata: {
          previousStatus: board.status,
          creatorUserId: board.creatorUserId,
          boardRevision: board.boardRevision,
          spaceRevision: board.spaceRevision,
          theme: board.theme,
          quotaCountReturned: 1,
          objectCount,
          reactionCount,
          mediaReferenceCount,
        },
      },
    });
    await writeAuditEvent(tx, {
      action: BOARD_AUDIT_ACTIONS.delete,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board",
      targetId: board.id,
      outcome: "success",
      requestId,
      changeSummary: {
        previousStatus: board.status,
        boardRevision: board.boardRevision,
        spaceRevision: board.spaceRevision,
        theme: board.theme,
        quotaCountReturned: 1,
        objectCount,
        reactionCount,
        mediaReferenceCount,
      },
    });
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "board_deleted",
      boardRevision: board.boardRevision,
      payload: { boardId },
      failTransactionOnError: true,
    });
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * K2 replay for permanent delete: the Board row is already gone, so replay
 * only re-checks that the same actor still has an active Family membership.
 * Idempotency keys are actor-scoped by the idempotency engine.
 */
export async function assertBoardDeleteReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  await requireActiveFamilyMembership(db, actor, familyId);
}
