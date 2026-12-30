import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { restoreRelationshipInputSchema } from "@/domain/schemas/relationship";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertRelationshipRestoreReplayAccess,
  restoreRelationship,
} from "@/server/members/relationships";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; relationshipId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, relationshipId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(restoreRelationshipInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.relationshipRestore,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${relationshipId}`,
      authorizeReplay: async () => {
        await assertRelationshipRestoreReplayAccess({
          db,
          actor,
          familyId,
          relationshipId,
        });
      },
      execute: async () => {
        const data = await restoreRelationship({
          db,
          actor,
          familyId,
          relationshipId,
          input,
          requestId,
        });
        return { data, status: 200, resourceId: relationshipId, revision: data.treeRevision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
