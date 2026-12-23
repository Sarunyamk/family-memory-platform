import { randomUUID } from "node:crypto";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { revokeAdminInvitation } from "@/server/auth/invitations";
import { getPrisma } from "@/server/db/prisma";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);

    const { id } = await context.params;
    await revokeAdminInvitation({ actor, invitationId: id, requestId, db });
    return apiNoContentResponse();
  });
}
