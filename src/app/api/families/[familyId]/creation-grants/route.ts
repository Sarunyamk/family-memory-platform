import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { issueCreationGrantInputSchema } from "@/domain/schemas/creation-grant";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { issueCreationGrant } from "@/server/families/creation-grants";
import { requireFamilyManager } from "@/server/families/family-access";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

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
    const input = parseRequestInput(issueCreationGrantInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.issueCreationGrant,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: familyId,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await issueCreationGrant({ actor, familyId, input, requestId, db });
        return { data, status: 201, resourceId: data.grantId };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
