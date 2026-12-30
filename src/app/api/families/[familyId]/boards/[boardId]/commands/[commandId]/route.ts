import { randomUUID } from "node:crypto";
import type { BoardCommandResultView } from "@/domain/schemas/board-commands";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { loadBoardOrThrow } from "@/server/boards/board-access";
import { getPrisma } from "@/server/db/prisma";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";
import { hashIdempotencyKey } from "@/server/idempotency/idempotency-hash";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string; commandId: string }> };

/**
 * Looks up the committed result of a board command (Idempotency-Key) for the
 * current actor. Expired/unknown commands and inaccessible boards return the
 * generic 404 without leaking prior results.
 */
export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, boardId, commandId } = await context.params;
    if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(commandId)) {
      throw notFoundOrNoAccessError();
    }
    await requireActiveFamilyMembership(db, actor, familyId);
    await loadBoardOrThrow(db, familyId, boardId);
    const record = await db.idempotencyRecord.findUnique({
      where: {
        actorScope_boardId_keyHash: {
          actorScope: `user:${actor.id}`,
          boardId,
          keyHash: hashIdempotencyKey(commandId),
        },
      },
    });
    const now = new Date();
    if (!record || record.state !== "completed" || record.expiresAt.getTime() <= now.getTime()) {
      throw notFoundOrNoAccessError();
    }
    const data: BoardCommandResultView = {
      commandId,
      action: record.action,
      status: record.resultStatus ?? 200,
      result: record.resultJson ?? null,
      expiresAt: record.expiresAt.toISOString(),
    };
    return apiJsonResponse(data, requestId);
  });
}
