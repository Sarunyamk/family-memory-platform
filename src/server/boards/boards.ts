import type { PrismaClient, User } from "@/generated/prisma/client";
import { BOARD_AUDIT_ACTIONS, BOARD_DEFAULTS } from "@/domain/constants/boards";
import type {
  BoardSheetLayoutInput,
  BoardView,
  CreateBoardInput,
  UpdateBoardInput,
} from "@/domain/schemas/board";
import { isBoardObjectTransformWithinSheet } from "@/domain/boards/board-object-geometry";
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
import { assertQuotaAllowsNewItem } from "@/server/quotas/quotas";
import { enqueueBoardRoomOutboxEvent } from "@/server/realtime/board-room-outbox";
import { assertBoardActive, boardActorRoleSummary, requireManagedBoard } from "./board-access";
import { boardCreatorSelect, projectBoard } from "./board-projection";

/**
 * Creates a Family-wide Board for any active Family member (Viewer included).
 * Quota count, insert, and audit share one transaction; the count locks the
 * Family quota key so concurrent creates cannot exceed the ceiling.
 */
export async function createBoard(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateBoardInput;
  requestId: string;
}): Promise<BoardView> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    await assertQuotaAllowsNewItem({
      tx,
      familyId,
      userId: access.actor.id,
      feature: "boards",
    });
    const created = await tx.board.create({
      data: {
        familyId,
        creatorUserId: access.actor.id,
        name: input.name,
        description: input.description ?? null,
        theme: input.theme ?? BOARD_DEFAULTS.theme,
        sheetX: BOARD_DEFAULTS.sheet.x,
        sheetY: BOARD_DEFAULTS.sheet.y,
        sheetWidth: BOARD_DEFAULTS.sheet.width,
        sheetHeight: BOARD_DEFAULTS.sheet.height,
      },
      include: { creator: { select: boardCreatorSelect } },
    });
    await writeAuditEvent(tx, {
      action: BOARD_AUDIT_ACTIONS.create,
      actorUserId: access.actor.id,
      actorRoleSummary: boardActorRoleSummary(access.membership),
      familyId,
      targetType: "board",
      targetId: created.id,
      outcome: "success",
      requestId,
      changeSummary: {
        theme: created.theme,
        status: created.status,
        boardRevision: created.boardRevision,
        spaceRevision: created.spaceRevision,
      },
    });
    return projectBoard(created, created.creator);
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Updates Board metadata/theme under expectedBoardRevision. Changing theme is
 * appearance-only and never touches sheet layout, objects, or spaceRevision.
 */
export async function updateBoard(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: UpdateBoardInput;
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
    assertBoardActive(board);
    if (board.boardRevision !== input.expectedBoardRevision) {
      throw revisionConflictError();
    }
    const updated = await tx.board.update({
      where: { id: board.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.theme !== undefined ? { theme: input.theme } : {}),
        boardRevision: { increment: 1 },
      },
      include: { creator: { select: boardCreatorSelect } },
    });
    const fields = Object.entries(input)
      .filter(([key, value]) => key !== "expectedBoardRevision" && value !== undefined)
      .map(([key]) => key);
    await writeAuditEvent(tx, {
      action: BOARD_AUDIT_ACTIONS.update,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board",
      targetId: board.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields,
        themeBefore: board.theme,
        themeAfter: updated.theme,
        boardRevisionBefore: board.boardRevision,
        boardRevisionAfter: updated.boardRevision,
      },
    });
    const view = projectBoard(updated, updated.creator);
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "board_updated",
      boardRevision: view.boardRevision,
      payload: { board: view },
      failTransactionOnError: true,
    });
    return view;
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Moves/resizes the shared sheet under expectedSpaceRevision. Metadata
 * revision is unaffected; only board managers may change the shared sheet.
 */
export async function updateBoardSheetLayout(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  input: BoardSheetLayoutInput;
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
    assertBoardActive(board);
    if (board.spaceRevision !== input.expectedSpaceRevision) {
      throw revisionConflictError();
    }
    if (input.width !== board.sheetWidth || input.height !== board.sheetHeight) {
      const objects = await tx.boardObject.findMany({
        where: { boardId: board.id },
        select: { x: true, y: true, width: true, height: true, rotation: true },
      });
      const allFit = objects.every((object) =>
        isBoardObjectTransformWithinSheet(object, {
          width: input.width,
          height: input.height,
        }),
      );
      if (!allFit) {
        throw stateConflictError("ไม่สามารถปรับขนาดแผ่นได้เพราะมีวัตถุอยู่นอกขอบแผ่น");
      }
    }
    const updated = await tx.board.update({
      where: { id: board.id },
      data: {
        sheetX: input.x,
        sheetY: input.y,
        sheetWidth: input.width,
        sheetHeight: input.height,
        spaceRevision: { increment: 1 },
      },
      include: { creator: { select: boardCreatorSelect } },
    });
    await writeAuditEvent(tx, {
      action: BOARD_AUDIT_ACTIONS.sheetLayout,
      actorUserId: freshActor.id,
      actorRoleSummary: boardActorRoleSummary(membership),
      familyId,
      targetType: "board",
      targetId: board.id,
      outcome: "success",
      requestId,
      changeSummary: {
        sheetBefore: {
          x: board.sheetX,
          y: board.sheetY,
          width: board.sheetWidth,
          height: board.sheetHeight,
        },
        sheetAfter: {
          x: updated.sheetX,
          y: updated.sheetY,
          width: updated.sheetWidth,
          height: updated.sheetHeight,
        },
        spaceRevisionBefore: board.spaceRevision,
        spaceRevisionAfter: updated.spaceRevision,
      },
    });
    const view = projectBoard(updated, updated.creator);
    await enqueueBoardRoomOutboxEvent({
      db: tx,
      boardId,
      eventType: "sheet_layout_updated",
      boardRevision: view.boardRevision,
      payload: { board: view },
      failTransactionOnError: true,
    });
    return view;
  }, DB_TRANSACTION_OPTIONS);
}
