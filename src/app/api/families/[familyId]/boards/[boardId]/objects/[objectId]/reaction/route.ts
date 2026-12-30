import { randomUUID } from "node:crypto";
import { boardObjectReactionInputSchema } from "@/domain/schemas/board-object";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import {
  clearBoardObjectReaction,
  setBoardObjectReaction,
} from "@/server/boards/board-object-reactions";
import { notifyBoardRoomEvent } from "@/server/realtime/notify-board-room-event";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string; objectId: string }> };

export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardObjectReactionInputSchema, body);
    const data = await setBoardObjectReaction({
      db,
      actor,
      familyId,
      boardId,
      objectId,
      input,
      requestId,
    });
    await notifyBoardRoomEvent({
      db,
      boardId,
      eventType: "reaction_changed",
      payload: { objectId, reactions: data },
    });
    return apiJsonResponse(data, requestId);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId, objectId } = await context.params;
    const data = await clearBoardObjectReaction({
      db,
      actor,
      familyId,
      boardId,
      objectId,
      requestId,
    });
    await notifyBoardRoomEvent({
      db,
      boardId,
      eventType: "reaction_changed",
      payload: { objectId, reactions: data },
    });
    return apiJsonResponse(data, requestId);
  });
}
