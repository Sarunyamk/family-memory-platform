import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { restoreMemberInputSchema } from "@/domain/schemas/member";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertMemberLifecycleReplayAccess,
  restoreMember,
} from "@/server/members/member-lifecycle";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memberId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memberId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(restoreMemberInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memberRestore,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${memberId}`,
      authorizeReplay: async () => {
        await assertMemberLifecycleReplayAccess({
          db,
          actor,
          familyId,
          memberId,
          mode: "restore",
        });
      },
      execute: async () => {
        const data = await restoreMember({
          db,
          actor,
          familyId,
          memberId,
          input,
          requestId,
        });
        return { data, status: 200, resourceId: memberId, revision: data.treeRevision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
