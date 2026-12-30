import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  removeMembershipInputSchema,
  updateMembershipRolesInputSchema,
} from "@/domain/schemas/family";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { requireFamilyManager } from "@/server/families/family-access";
import { removeFamilyMembership, updateMembershipRoles } from "@/server/families/memberships";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { revokeBoardRoomConnectionsForActorInFamily } from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; userId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateMembershipRolesInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.updateMembershipRoles,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${userId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await updateMembershipRoles({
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
          resourceId: userId,
          revision: data.authorizationRevision,
        };
      },
    });
    if (!outcome.replayed) {
      await revokeBoardRoomConnectionsForActorInFamily({
        db,
        familyId,
        actorId: userId,
        reason: "roles_changed",
      });
    }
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
    const input = parseRequestInput(removeMembershipInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.removeFamilyMembership,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${userId}`,
      authorizeReplay: async () => {
        await requireFamilyManager(db, actor, familyId);
      },
      execute: async () => {
        const data = await removeFamilyMembership({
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
    if (!outcome.replayed) {
      await revokeBoardRoomConnectionsForActorInFamily({
        db,
        familyId,
        actorId: userId,
        reason: "membership_removed",
      });
    }
    return apiNoContentResponse();
  });
}
