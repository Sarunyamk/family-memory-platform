import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { assertFamilyOwnerOrSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { revokeFamilyInvitation } from "@/server/auth/invitations";
import { getPrisma } from "@/server/db/prisma";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ familyId: string; id: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, id } = await context.params;
    await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.revokeFamilyInvitation,
      idempotencyClass: "K2",
      required: true,
      payload: { familyId, invitationId: id },
      targetContext: `${familyId}:${id}`,
      authorizeReplay: async () => {
        await assertFamilyOwnerOrSuperAdmin(db, actor, familyId);
      },
      execute: async () => {
        await revokeFamilyInvitation({ actor, familyId, invitationId: id, requestId, db });
        return { status: 204, resourceId: id };
      },
    });
    return apiNoContentResponse();
  });
}
