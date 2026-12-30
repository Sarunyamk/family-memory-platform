import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { updateFamilyInputSchema } from "@/domain/schemas/family";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { getFamilyContext, updateFamily } from "@/server/families/families";
import { requireFamilyManager } from "@/server/families/family-access";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ familyId: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const data = await getFamilyContext({ actor, familyId, db });
    return apiJsonResponse(data, requestId);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ familyId: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateFamilyInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.updateFamily,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: familyId,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await updateFamily({ actor, familyId, input, requestId, db });
        return {
          data,
          status: 200,
          resourceId: familyId,
          revision: data.settingsRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
