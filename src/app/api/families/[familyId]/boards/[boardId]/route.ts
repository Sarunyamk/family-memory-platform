import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  deleteBoardInputSchema,
  updateBoardInputSchema,
  type BoardView,
} from "@/domain/schemas/board";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertBoardManageReplayAccess } from "@/server/boards/board-access";
import { assertBoardDeleteReplayAccess, deleteBoard } from "@/server/boards/board-lifecycle";
import { getBoard } from "@/server/boards/board-read";
import { cancelBoardEditSessions } from "@/server/boards/board-edit-session";
import { updateBoard } from "@/server/boards/boards";
import { notifyBoardRoomEvent } from "@/server/realtime/notify-board-room-event";
import { revokeBoardRoomConnectionsForBoard } from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const data = await getBoard({ db, actor, familyId, boardId });
    return apiJsonResponse(data, requestId);
  });
}

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateBoardInputSchema, body);
    const updatedBoardRef: { current: BoardView | null } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardUpdate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}`,
      authorizeReplay: async () => {
        await assertBoardManageReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        const data = await updateBoard({
          db,
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        updatedBoardRef.current = data;
        return {
          data,
          status: 200,
          resourceId: data.boardId,
          revision: data.boardRevision,
        };
      },
    });
    const updatedBoard = updatedBoardRef.current;
    if (!outcome.replayed && updatedBoard) {
      await notifyBoardRoomEvent({
        db,
        boardId,
        eventType: "board_updated",
        payload: { board: updatedBoard },
        boardRevision: updatedBoard.boardRevision,
      });
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(deleteBoardInputSchema, body);
    let deletedBoard = false;

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardDelete,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${boardId}`,
      authorizeReplay: async () => {
        await assertBoardDeleteReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        await deleteBoard({
          db,
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        deletedBoard = true;
        return { status: 204, resourceId: boardId };
      },
    });
    if (!outcome.replayed && deletedBoard) {
      await cancelBoardEditSessions({ boardId, reason: "board_deleted" });
      await notifyBoardRoomEvent({
        db,
        boardId,
        eventType: "board_deleted",
        payload: { boardId },
        boardRevision: input.expectedBoardRevision,
      });
      await revokeBoardRoomConnectionsForBoard(boardId, "board_deleted");
    }
    if (outcome.status === 204) return apiNoContentResponse();
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
