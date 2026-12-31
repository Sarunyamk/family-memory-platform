import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { isUuid } from "@/lib/validation/is-uuid";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { revokeAdminRecoveryLink } from "@/server/auth/recoveries";
import { getPrisma } from "@/server/db/prisma";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ recoveryId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);

    const { recoveryId } = await context.params;
    if (!isUuid(recoveryId)) throw notFoundOrNoAccessError();

    await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.revokeAdminRecovery,
      idempotencyClass: "K2",
      required: true,
      payload: { recoveryId },
      targetContext: recoveryId,
      execute: async () => {
        await revokeAdminRecoveryLink({ actor, recoveryId, requestId, db });
        return { status: 204, resourceId: recoveryId };
      },
    });
    return apiNoContentResponse();
  });
}
