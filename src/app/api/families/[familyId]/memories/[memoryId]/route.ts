import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { deleteMemoryInputSchema } from "@/domain/schemas/memory";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertMemoryDeleteReplayAccess, deleteMemory } from "@/server/memories/memory-delete";
import { getMemoryDetail } from "@/server/memories/memory-read";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memoryId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, memoryId } = await context.params;
    const data = await getMemoryDetail({ db, actor, familyId, memoryId });
    return apiJsonResponse(data, requestId);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memoryId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(deleteMemoryInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memoryDelete,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${memoryId}`,
      authorizeReplay: async () => {
        await assertMemoryDeleteReplayAccess({ db, actor, familyId, memoryId });
      },
      execute: async () => {
        await deleteMemory({
          db,
          actor,
          familyId,
          memoryId,
          input,
          requestId,
        });
        return { status: 204, resourceId: memoryId };
      },
    });
    if (outcome.status === 204) return apiNoContentResponse();
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
