import { randomUUID } from "node:crypto";
import { updatePlatformRoleInputSchema } from "@/domain/schemas/admin-user";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { updatePlatformRole } from "@/server/admin/user-administration";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ userId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);
    const { userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updatePlatformRoleInputSchema, body);
    const data = await updatePlatformRole({ actor, targetUserId: userId, input, requestId, db });
    return apiJsonResponse(data, requestId);
  });
}
