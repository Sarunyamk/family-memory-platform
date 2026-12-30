import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { updateUserStatusInputSchema } from "@/domain/schemas/admin-user";
import { updateUserStatus } from "@/server/admin/user-administration";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { revokeBoardRoomConnectionsForUser } from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ userId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);
    const { userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateUserStatusInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.updateUserStatus,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: userId,
      execute: async () => {
        const data = await updateUserStatus({
          actor,
          targetUserId: userId,
          input,
          requestId,
          db,
        });
        return {
          data,
          status: 200,
          resourceId: data.userId,
          revision: data.accountRevision,
        };
      },
    });
    if (!outcome.replayed && input.status !== "active") {
      await revokeBoardRoomConnectionsForUser({
        db,
        userId,
        reason: "account_inactive",
      });
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
