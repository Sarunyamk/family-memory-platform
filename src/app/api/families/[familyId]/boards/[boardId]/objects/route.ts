import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { createBoardObjectInputSchema, type BoardObjectView } from "@/domain/schemas/board-object";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertBoardObjectManageReplayAccess } from "@/server/boards/board-object-access";
import { createBoardObject } from "@/server/boards/board-objects";
import { notifyBoardRoomEvent } from "@/server/realtime/notify-board-room-event";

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
    const input = parseRequestInput(createBoardObjectInputSchema, body);
    const createdObjectRef: { current: BoardObjectView | null } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardObjectCreate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}`,
      authorizeReplay: async (record) => {
        await assertBoardObjectManageReplayAccess({
          db,
          actor,
          familyId,
          boardId,
          objectId: record.resultResourceId ?? "",
        });
      },
      execute: async () => {
        const data = await createBoardObject({
          db,
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        createdObjectRef.current = data;
        return {
          data,
          status: 201,
          resourceId: data.objectId,
          revision: data.revision,
        };
      },
    });
    const createdObject = createdObjectRef.current;
    if (!outcome.replayed && createdObject) {
      await notifyBoardRoomEvent({
        db,
        boardId,
        eventType: "object_created",
        payload: { object: createdObject },
      });
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
