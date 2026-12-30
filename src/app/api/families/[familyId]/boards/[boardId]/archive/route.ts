import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { boardLifecycleInputSchema, type BoardView } from "@/domain/schemas/board";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { cancelBoardEditSessions } from "@/server/boards/board-edit-session";
import { archiveBoard, assertBoardLifecycleReplayAccess } from "@/server/boards/board-lifecycle";
import { notifyBoardRoomEvent } from "@/server/realtime/notify-board-room-event";
import { revokeBoardRoomConnectionsForBoard } from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardLifecycleInputSchema, body);
    const archivedBoardRef: { current: BoardView | null } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardArchive,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${boardId}`,
      authorizeReplay: async () => {
        await assertBoardLifecycleReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        const data = await archiveBoard({
          db,
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        archivedBoardRef.current = data;
        return {
          data,
          status: 200,
          resourceId: data.boardId,
          revision: data.boardRevision,
        };
      },
    });
    const archivedBoard = archivedBoardRef.current;
    if (!outcome.replayed && archivedBoard) {
      await cancelBoardEditSessions({ boardId, reason: "board_archived" });
      await notifyBoardRoomEvent({
        db,
        boardId,
        eventType: "board_archived",
        payload: { board: archivedBoard },
        boardRevision: archivedBoard.boardRevision,
      });
      await revokeBoardRoomConnectionsForBoard(boardId, "board_archived");
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
