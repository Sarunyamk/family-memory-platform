import { randomUUID } from "node:crypto";
import { createPendingUserInputSchema } from "@/domain/schemas/account";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { createPendingUser } from "@/server/auth/pending-users";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);

    const body = await readJsonBody(request);
    const input = parseRequestInput(createPendingUserInputSchema, body);
    const data = await createPendingUser({ actor, input, requestId, db });
    return apiJsonResponse(data, requestId, 201);
  });
}
