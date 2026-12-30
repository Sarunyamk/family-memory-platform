import { randomUUID } from "node:crypto";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { loadBoardOrThrow } from "@/server/boards/board-access";
import { boardActorAvatarUrl } from "@/server/boards/board-actor-avatar-url";
import { boardActorDisplayName } from "@/server/boards/board-actor-display-name";
import { flushBoardRoomOutboxForBoard } from "@/server/realtime/board-room-outbox";
import { issueBoardRealtimeToken } from "@/server/realtime/issue-board-realtime-token";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor, session } = await requireCurrentUserSession(request, db);
    const { familyId, boardId } = await context.params;
    await requireActiveFamilyMembership(db, actor, familyId);
    await loadBoardOrThrow(db, familyId, boardId);
    await flushBoardRoomOutboxForBoard(db, boardId);
    const data = issueBoardRealtimeToken({
      familyId,
      boardId,
      userId: actor.id,
      sessionId: session.id,
      displayName: boardActorDisplayName(actor),
      avatarUrl: boardActorAvatarUrl(actor.image),
    });
    return apiJsonResponse(data, requestId);
  });
}
