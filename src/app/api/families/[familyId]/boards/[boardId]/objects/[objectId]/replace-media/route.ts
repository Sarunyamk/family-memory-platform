import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  replaceBoardObjectMediaInputSchema,
  type BoardObjectView,
} from "@/domain/schemas/board-object";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  completeBoardObjectEditSession,
  requireBoardObjectMutationSession,
} from "@/server/boards/board-edit-session";
import { assertBoardObjectManageReplayAccess } from "@/server/boards/board-object-access";
import { replaceBoardObjectImage } from "@/server/boards/board-objects";
import { notifyBoardRoomEvent } from "@/server/realtime/notify-board-room-event";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string; objectId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(replaceBoardObjectMediaInputSchema, body);
    const replacedObjectRef: { current: BoardObjectView | null } = { current: null };
    const editSessionRef: {
      current: { editSessionId: string; clientInstanceId: string } | null;
    } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardObjectReplaceMedia,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}:${objectId}`,
      authorizeReplay: async () => {
        await assertBoardObjectManageReplayAccess({
          db,
          actor,
          familyId,
          boardId,
          objectId,
        });
      },
      execute: async () => {
        editSessionRef.current = await requireBoardObjectMutationSession({
          boardId,
          objectId,
          actorId: actor.id,
          input,
        });
        const data = await replaceBoardObjectImage({
          db,
          actor,
          familyId,
          boardId,
          objectId,
          input,
          requestId,
        });
        replacedObjectRef.current = data;
        return {
          data,
          status: 200,
          resourceId: data.objectId,
          revision: data.revision,
        };
      },
    });
    const replacedObject = replacedObjectRef.current;
    if (!outcome.replayed && replacedObject) {
      await notifyBoardRoomEvent({
        db,
        boardId,
        eventType: "object_updated",
        payload: { object: replacedObject },
      });
      const editSession = editSessionRef.current;
      if (editSession) {
        await completeBoardObjectEditSession({
          boardId,
          objectId,
          actorId: actor.id,
          editSessionId: editSession.editSessionId,
          clientInstanceId: editSession.clientInstanceId,
          reason: "replaced_media",
        });
      }
    }
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
