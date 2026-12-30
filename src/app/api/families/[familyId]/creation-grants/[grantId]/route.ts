import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { revokeCreationGrant } from "@/server/families/creation-grants";
import { requireFamilyManager } from "@/server/families/family-access";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; grantId: string }> };

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, grantId } = await context.params;
    await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.revokeCreationGrant,
      idempotencyClass: "K2",
      required: true,
      payload: { familyId, grantId },
      targetContext: `${familyId}:${grantId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        await revokeCreationGrant({ actor, familyId, grantId, requestId, db });
        return { status: 204, resourceId: grantId };
      },
    });
    return apiNoContentResponse();
  });
}
