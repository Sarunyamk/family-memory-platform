import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { addGroupMembershipInputSchema } from "@/domain/schemas/group";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { addGroupMembership, assertGroupReplayAccess } from "@/server/families/groups";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; groupId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, groupId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(addGroupMembershipInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.addGroupMembership,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${groupId}`,
      authorizeReplay: async () => {
        await assertGroupReplayAccess({ db, actor, familyId, groupId });
      },
      execute: async () => {
        const data = await addGroupMembership({
          actor,
          familyId,
          groupId,
          input,
          requestId,
          db,
        });
        return {
          data,
          status: 201,
          resourceId: data.userId,
          revision: data.authorizationRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
