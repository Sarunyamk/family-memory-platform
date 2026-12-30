import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { addProfileHelperInputSchema } from "@/domain/schemas/member";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  addProfileHelper,
  assertProfileHelperManagerReplayAccess,
  listProfileHelpers,
} from "@/server/members/member-helpers";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memberId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, memberId } = await context.params;
    const data = await listProfileHelpers({ db, actor, familyId, memberId });
    return apiJsonResponse(data, requestId);
  });
}

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memberId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(addProfileHelperInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memberHelperAdd,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${memberId}`,
      authorizeReplay: async () => {
        await assertProfileHelperManagerReplayAccess({ db, actor, familyId, memberId });
      },
      execute: async () => {
        const data = await addProfileHelper({
          db,
          actor,
          familyId,
          memberId,
          input,
          requestId,
        });
        return {
          data,
          status: 201,
          resourceId: data.userId,
          revision: data.custodyRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
