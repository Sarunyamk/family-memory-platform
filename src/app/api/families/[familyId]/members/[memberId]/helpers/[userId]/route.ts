import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { removeProfileHelperInputSchema } from "@/domain/schemas/member";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readOptionalJsonBody } from "@/server/http/read-optional-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertProfileHelperManagerReplayAccess,
  removeProfileHelper,
} from "@/server/members/member-helpers";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memberId: string; userId: string }> };

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memberId, userId } = await context.params;
    const rawBody = await readOptionalJsonBody(request);
    const input =
      rawBody === undefined ? {} : parseRequestInput(removeProfileHelperInputSchema, rawBody);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memberHelperRemove,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${memberId}:${userId}`,
      authorizeReplay: async () => {
        await assertProfileHelperManagerReplayAccess({ db, actor, familyId, memberId });
      },
      execute: async () => {
        const data = await removeProfileHelper({
          db,
          actor,
          familyId,
          memberId,
          targetUserId: userId,
          expectedCustodyRevision: input.expectedCustodyRevision,
          requestId,
        });
        return {
          data,
          status: 200,
          resourceId: userId,
          revision: data.custodyRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
