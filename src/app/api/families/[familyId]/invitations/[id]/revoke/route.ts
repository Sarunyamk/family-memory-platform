import { randomUUID } from "node:crypto";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { revokeFamilyInvitation } from "@/server/auth/invitations";
import { getPrisma } from "@/server/db/prisma";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ familyId: string; id: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, id } = await context.params;

    await revokeFamilyInvitation({ actor, familyId, invitationId: id, requestId, db });
    return apiNoContentResponse();
  });
}
