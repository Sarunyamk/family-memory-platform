import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  deleteBoardObjectInputSchema,
  updateBoardObjectInputSchema,
  type BoardObjectView,
} from "@/domain/schemas/board-object";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertBoardObjectDeleteReplayAccess,
  assertBoardObjectManageReplayAccess,
} from "@/server/boards/board-object-access";
import {
  completeBoardObjectEditSession,
  requireBoardObjectMutationSession,
} from "@/server/boards/board-edit-session";
import { deleteBoardObject } from "@/server/boards/board-object-lifecycle";
import { updateBoardObject } from "@/server/boards/board-objects";
import { flushBoardRoomOutboxForBoard } from "@/server/realtime/board-room-outbox";
import type { DeletedBoardObjectSnapshot } from "@/domain/schemas/board-object-restore";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string; objectId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateBoardObjectInputSchema, body);
    const updatedObjectRef: { current: BoardObjectView | null } = { current: null };
    const editSessionRef: {
      current: { editSessionId: string; clientInstanceId: string } | null;
    } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardObjectUpdate,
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
        const data = await updateBoardObject({
          db,
          actor,
          familyId,
          boardId,
          objectId,
          input,
          requestId,
        });
        updatedObjectRef.current = data;
        return {
          data,
          status: 200,
          resourceId: data.objectId,
          revision: data.revision,
        };
      },
    });
    const updatedObject = updatedObjectRef.current;
    if (!outcome.replayed && updatedObject) {
      await flushBoardRoomOutboxForBoard(db, boardId);
      const editSession = editSessionRef.current;
      if (editSession) {
        await completeBoardObjectEditSession({
          boardId,
          objectId,
          actorId: actor.id,
          editSessionId: editSession.editSessionId,
          clientInstanceId: editSession.clientInstanceId,
          reason: "saved",
        });
      }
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
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(deleteBoardObjectInputSchema, body);
    let deletedObject = false;
    const deletedSnapshotRef: { current: DeletedBoardObjectSnapshot | null } = { current: null };
    const editSessionRef: {
      current: { editSessionId: string; clientInstanceId: string } | null;
    } = { current: null };

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardObjectDelete,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}:${objectId}`,
      authorizeReplay: async () => {
        await assertBoardObjectDeleteReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        editSessionRef.current = await requireBoardObjectMutationSession({
          boardId,
          objectId,
          actorId: actor.id,
          input,
        });
        deletedSnapshotRef.current = await deleteBoardObject({
          db,
          actor,
          familyId,
          boardId,
          objectId,
          input,
          requestId,
        });
        deletedObject = true;
        return { status: 204, data: deletedSnapshotRef.current, resourceId: objectId };
      },
    });
    if (!outcome.replayed && deletedObject) {
      await flushBoardRoomOutboxForBoard(db, boardId);
      const editSession = editSessionRef.current;
      if (editSession) {
        await completeBoardObjectEditSession({
          boardId,
          objectId,
          actorId: actor.id,
          editSessionId: editSession.editSessionId,
          clientInstanceId: editSession.clientInstanceId,
          reason: "deleted",
        });
      }
    }
    if (outcome.status === 204) return apiNoContentResponse();
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
