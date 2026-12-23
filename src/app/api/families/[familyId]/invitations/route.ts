import { randomUUID } from "node:crypto";
import { issueOwnerInvitationInputSchema } from "@/domain/schemas/invitation";
import { assertFamilyOwnerOrSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { issueOwnerInvitation } from "@/server/auth/invitations";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ familyId: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId } = await context.params;
    await assertFamilyOwnerOrSuperAdmin(db, actor, familyId);

    const body = await readJsonBody(request);
    const input = parseRequestInput(issueOwnerInvitationInputSchema, body);
    const data = await issueOwnerInvitation({ actor, familyId, input, requestId, db });
    return apiJsonResponse(data, requestId, 201);
  });
}
