import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { setStorageCapInputSchema } from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { loadFamilyOrThrow } from "@/server/families/family-access";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { setFamilyStorageCap } from "@/server/quotas/storage-administration";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);
    const { familyId } = await context.params;
    if (!isUuid(familyId)) throw notFoundOrNoAccessError();
    const body = await readJsonBody(request);
    const input = parseRequestInput(setStorageCapInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.updateStorageCap,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: familyId,
      authorizeReplay: async () => {
        assertSuperAdmin(actor);
        await loadFamilyOrThrow(db, familyId);
      },
      execute: async () => {
        const data = await setFamilyStorageCap({ db, actor, familyId, input, requestId });
        return { data, status: 200, resourceId: familyId, revision: data.revision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
