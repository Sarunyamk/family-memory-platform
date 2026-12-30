import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  deleteMemorySceneInputSchema,
  updateMemorySceneInputSchema,
} from "@/domain/schemas/memory";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertMemorySceneMutationReplayAccess,
  deleteMemoryScene,
  updateMemoryScene,
} from "@/server/memories/memory-scenes";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memoryId: string; sceneId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memoryId, sceneId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateMemorySceneInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memorySceneUpdate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${memoryId}:${sceneId}`,
      authorizeReplay: async () => {
        await assertMemorySceneMutationReplayAccess({ db, actor, familyId, memoryId });
      },
      execute: async () => {
        const data = await updateMemoryScene({
          db,
          actor,
          familyId,
          memoryId,
          sceneId,
          input,
          requestId,
        });
        return {
          data,
          status: 200,
          resourceId: memoryId,
          revision: data.draftRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memoryId, sceneId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(deleteMemorySceneInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memorySceneDelete,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${memoryId}:${sceneId}`,
      authorizeReplay: async () => {
        await assertMemorySceneMutationReplayAccess({ db, actor, familyId, memoryId });
      },
      execute: async () => {
        const data = await deleteMemoryScene({
          db,
          actor,
          familyId,
          memoryId,
          sceneId,
          input,
          requestId,
        });
        return {
          data,
          status: 200,
          resourceId: memoryId,
          revision: data.draftRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
