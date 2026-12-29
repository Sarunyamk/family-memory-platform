import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  deleteBoardObjectInputSchema,
  updateBoardObjectInputSchema,
} from "@/domain/schemas/board-object";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertBoardObjectDeleteReplayAccess,
  assertBoardObjectManageReplayAccess,
} from "@/server/boards/board-object-access";
import { deleteBoardObject } from "@/server/boards/board-object-lifecycle";
import { updateBoardObject } from "@/server/boards/board-objects";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string; objectId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateBoardObjectInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.boardObjectUpdate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}:${objectId}`,
      authorizeReplay: async () => {
        await assertBoardObjectManageReplayAccess({
          db,
          actor,
          familyId,
          boardId,
          objectId,
        });
      },
      execute: async () => {
        const data = await updateBoardObject({
          db,
          actor,
          familyId,
          boardId,
          objectId,
          input,
          requestId,
        });
        return {
          data,
          status: 200,
          resourceId: data.objectId,
          revision: data.revision,
        };
      },
    });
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
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(deleteBoardObjectInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.boardObjectDelete,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}:${objectId}`,
      authorizeReplay: async () => {
        await assertBoardObjectDeleteReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        await deleteBoardObject({
          db,
          actor,
          familyId,
          boardId,
          objectId,
          input,
          requestId,
        });
        return { status: 204, resourceId: objectId };
      },
    });
    if (outcome.status === 204) return apiNoContentResponse();
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
