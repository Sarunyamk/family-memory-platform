import { randomUUID } from "node:crypto";
import { revokeOwnAccountSession } from "@/server/auth/account-sessions";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { revokeBoardRoomConnectionsForSession } from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ sessionId: string }> };

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { sessionId } = await context.params;
    await revokeOwnAccountSession({
      db,
      userId: actor.id,
      sessionId,
      actorRoleSummary: actor.platformRole ?? "user",
      requestId,
    });
    await revokeBoardRoomConnectionsForSession({
      db,
      userId: actor.id,
      sessionId,
      reason: "session_revoked",
    });
    return apiNoContentResponse();
  });
}
