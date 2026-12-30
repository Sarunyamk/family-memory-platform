import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { ownerMutationInputSchema } from "@/domain/schemas/family";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { requireFamilyManager } from "@/server/families/family-access";
import { addFamilyOwner, removeFamilyOwner } from "@/server/families/memberships";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; userId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(ownerMutationInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.addFamilyOwner,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${userId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await addFamilyOwner({
          actor,
          familyId,
          targetUserId: userId,
          input,
          requestId,
          db,
        });
        return { data, status: 200, resourceId: userId, revision: data.authorizationRevision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(ownerMutationInputSchema, body);
    await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.removeFamilyOwner,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${userId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await removeFamilyOwner({
          actor,
          familyId,
          targetUserId: userId,
          input,
          requestId,
          db,
        });
        return { status: 204, resourceId: userId, revision: data.authorizationRevision };
      },
    });
    return apiNoContentResponse();
  });
}
