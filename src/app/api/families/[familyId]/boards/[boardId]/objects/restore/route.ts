import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import type { BoardObjectView } from "@/domain/schemas/board-object";
import { restoreDeletedBoardObjectInputSchema } from "@/domain/schemas/board-object-restore";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertBoardObjectManageReplayAccess } from "@/server/boards/board-object-access";
import { restoreDeletedBoardObject } from "@/server/boards/board-object-restore";
import { flushBoardRoomOutboxForBoard } from "@/server/realtime/board-room-outbox";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string }> };

/**
 * Undoes the caller's most recent board-object delete while its K1
 * idempotency snapshot is still valid. The restored object keeps its id,
 * creator credit, layer, image reference and reactions.
 */
export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(restoreDeletedBoardObjectInputSchema, body);
    const restoredObjectRef: { current: BoardObjectView | null } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardObjectRestore,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}:restore:${input.objectId}`,
      authorizeReplay: async () => {
        await assertBoardObjectManageReplayAccess({
          db,
          actor,
          familyId,
          boardId,
          objectId: input.objectId,
        });
      },
      execute: async () => {
        const data = await restoreDeletedBoardObject({
          db,
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        restoredObjectRef.current = data;
        return {
          data,
          status: 200,
          resourceId: data.objectId,
          revision: data.revision,
        };
      },
    });
    if (!outcome.replayed && restoredObjectRef.current) {
      await flushBoardRoomOutboxForBoard(db, boardId);
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
