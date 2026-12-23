import { randomUUID } from "node:crypto";
import { updateFamilyInputSchema } from "@/domain/schemas/family";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { getFamilyContext, updateFamily } from "@/server/families/families";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ familyId: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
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
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateFamilyInputSchema, body);
    const data = await updateFamily({ actor, familyId, input, requestId, db });
    return apiJsonResponse(data, requestId);
  });
}
