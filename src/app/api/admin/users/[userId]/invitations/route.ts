import { randomUUID } from "node:crypto";
import { issueAdminInvitationInputSchema } from "@/domain/schemas/invitation";
import { isUuid } from "@/lib/validation/is-uuid";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { issueAdminInvitation } from "@/server/auth/invitations";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ userId: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);

    const { userId } = await context.params;
    if (!isUuid(userId)) throw notFoundOrNoAccessError();

    const body = await readJsonBody(request);
    const input = parseRequestInput(issueAdminInvitationInputSchema, body);
    const data = await issueAdminInvitation({ actor, targetUserId: userId, input, requestId, db });
    return apiJsonResponse(data, requestId, 201);
  });
}
