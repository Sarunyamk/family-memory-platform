import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { memoryLifecycleInputSchema } from "@/domain/schemas/memory";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertMemoryLifecycleReplayAccess,
  unpublishMemory,
} from "@/server/memories/memory-lifecycle";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memoryId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memoryId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(memoryLifecycleInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memoryUnpublish,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${memoryId}`,
      authorizeReplay: async () => {
        await assertMemoryLifecycleReplayAccess({ db, actor, familyId, memoryId });
      },
      execute: async () => {
        const data = await unpublishMemory({
          db,
          actor,
          familyId,
          memoryId,
          input,
          requestId,
        });
        return {
          data,
          status: 200,
          resourceId: memoryId,
          revision: data.statusRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
