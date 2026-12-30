import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { createRelationshipInputSchema } from "@/domain/schemas/relationship";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertRelationshipManagerReplayAccess,
  createRelationship,
} from "@/server/members/relationships";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(createRelationshipInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.relationshipCreate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: familyId,
      authorizeReplay: async (record) => {
        await assertRelationshipManagerReplayAccess({
          db,
          actor,
          familyId,
          relationshipId: record.resultResourceId ?? undefined,
        });
      },
      execute: async () => {
        const data = await createRelationship({
          db,
          actor,
          familyId,
          input,
          requestId,
        });
        return {
          data,
          status: 201,
          resourceId: data.relationship.relationshipId,
          revision: data.treeRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
