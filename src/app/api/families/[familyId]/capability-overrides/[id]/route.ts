import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  deleteCapabilityOverrideInputSchema,
  setCapabilityOverrideInputSchema,
} from "@/domain/schemas/capability-override";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import {
  deleteCapabilityOverride,
  setCapabilityOverride,
} from "@/server/families/capability-overrides";
import { requireFamilyManager } from "@/server/families/family-access";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; id: string }> };

// Same dynamic segment name is required by Next.js; PUT treats `id` as userId
// and DELETE treats `id` as overrideId per the frozen action contract.
export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, id: userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(setCapabilityOverrideInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.setCapabilityOverride,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${userId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await setCapabilityOverride({
          actor,
          familyId,
          targetUserId: userId,
          input,
          requestId,
          db,
        });
        return {
          data,
          status: 200,
          resourceId: data.override.overrideId,
          revision: data.authorizationRevision,
        };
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
    const { familyId, id: overrideId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(deleteCapabilityOverrideInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.deleteCapabilityOverride,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${overrideId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await deleteCapabilityOverride({
          actor,
          familyId,
          overrideId,
          input,
          requestId,
          db,
        });
        return {
          data,
          status: 200,
          resourceId: overrideId,
          revision: data.authorizationRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
