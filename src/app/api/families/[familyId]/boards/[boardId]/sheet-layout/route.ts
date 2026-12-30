import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { boardSheetLayoutInputSchema, type BoardView } from "@/domain/schemas/board";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertBoardManageReplayAccess } from "@/server/boards/board-access";
import { updateBoardSheetLayout } from "@/server/boards/boards";
import { notifyBoardRoomEvent } from "@/server/realtime/notify-board-room-event";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string }> };

export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardSheetLayoutInputSchema, body);
    const layoutBoardRef: { current: BoardView | null } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardSheetLayout,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}`,
      authorizeReplay: async () => {
        await assertBoardManageReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        const data = await updateBoardSheetLayout({
          db,
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        layoutBoardRef.current = data;
        return {
          data,
          status: 200,
          resourceId: data.boardId,
          revision: data.spaceRevision,
        };
      },
    });
    const layoutBoard = layoutBoardRef.current;
    if (!outcome.replayed && layoutBoard) {
      await notifyBoardRoomEvent({
        db,
        boardId,
        eventType: "sheet_layout_updated",
        payload: { board: layoutBoard },
        boardRevision: layoutBoard.boardRevision,
      });
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
