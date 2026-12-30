import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { reissueAdminInvitation } from "@/server/auth/invitations";
import { redactIssuedInvitationForReplay } from "@/server/auth/invitation-idempotency-result";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);

    const { id } = await context.params;
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.reissueAdminInvitation,
      idempotencyClass: "K2",
      required: true,
      payload: { invitationId: id },
      targetContext: id,
      serializeResult: redactIssuedInvitationForReplay,
      execute: async () => {
        const data = await reissueAdminInvitation({ actor, invitationId: id, requestId, db });
        return { data, status: 201, resourceId: data.invitationId };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
