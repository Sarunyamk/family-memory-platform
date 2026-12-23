import { randomUUID } from "node:crypto";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { reissueFamilyInvitation } from "@/server/auth/invitations";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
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

    const data = await reissueFamilyInvitation({
      actor,
      familyId,
      invitationId: id,
      requestId,
      db,
    });
    return apiJsonResponse(data, requestId, 201);
  });
}
