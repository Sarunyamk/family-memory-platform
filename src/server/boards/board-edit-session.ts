import type { PrismaClient, User } from "@/generated/prisma/client";
import type {
  BoardEditSessionRenewView,
  BoardEditSessionView,
} from "@/domain/schemas/board-edit-session";
import { validationFailedError } from "@/server/http/api-errors";
import { logServerError } from "@/server/observability/server-logger";
import {
  acquireRoomEditSession,
  listRoomEditSessions,
  releaseAllRoomEditSessions,
  releaseRoomEditSession,
  renewRoomEditSession,
  verifyRoomEditSession,
} from "@/server/realtime/board-edit-session-room";
import { assertBoardActive } from "./board-access";
import { boardActorDisplayName } from "./board-actor-display-name";
import { requireManagedBoardObject } from "./board-object-access";

/** Acquires a page-bound edit session after re-checking current object rights/status. */
export async function acquireBoardObjectEditSession(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  clientInstanceId: string;
  connectionId?: string;
}): Promise<BoardEditSessionView> {
  const { db, actor, familyId, boardId, objectId, clientInstanceId, connectionId } = params;
  const managed = await requireManagedBoardObject({
    db,
    actor,
    familyId,
    boardId,
    objectId,
  });
  assertBoardActive(managed.board);
  const session = await acquireRoomEditSession({
    boardId,
    objectId,
    actorId: managed.actor.id,
    actorDisplayName: boardActorDisplayName(managed.actor),
    clientInstanceId,
    ...(connectionId ? { connectionId } : {}),
  });
  return {
    editSessionId: session.editSessionId,
    objectId: session.objectId,
    objectRevision: managed.object.revision,
    expiresAt: session.expiresAt,
  };
}

/** Renews an active page-bound edit session; the actor/object rights are re-checked. */
export async function renewBoardObjectEditSession(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
  editSessionId: string;
  clientInstanceId: string;
  connectionId?: string;
}): Promise<BoardEditSessionRenewView> {
  const { db, actor, familyId, boardId, objectId, editSessionId, clientInstanceId, connectionId } =
    params;
  const managed = await requireManagedBoardObject({
    db,
    actor,
    familyId,
    boardId,
    objectId,
  });
  assertBoardActive(managed.board);
  return renewRoomEditSession({
    boardId,
    objectId,
    actorId: managed.actor.id,
    clientInstanceId,
    editSessionId,
    ...(connectionId ? { connectionId } : {}),
  });
}

/** Releases a page-bound edit session idempotently (DELETE endpoint). */
export async function releaseBoardObjectEditSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  editSessionId: string;
  clientInstanceId: string;
  reason?: string;
}): Promise<void> {
  await releaseRoomEditSession({
    boardId: params.boardId,
    objectId: params.objectId,
    actorId: params.actorId,
    clientInstanceId: params.clientInstanceId,
    editSessionId: params.editSessionId,
    reason: params.reason ?? "released",
  });
}

export type BoardObjectMutationSessionFields = {
  editSessionId?: string;
  clientInstanceId?: string;
};

/** Validates required mutation session fields and verifies the active DO session. */
export async function requireBoardObjectMutationSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  input: BoardObjectMutationSessionFields;
}): Promise<{ editSessionId: string; clientInstanceId: string }> {
  const { editSessionId, clientInstanceId } = params.input;
  if (!editSessionId || !clientInstanceId) {
    throw validationFailedError([
      ...(editSessionId ? [] : [{ field: "editSessionId", code: "required" }]),
      ...(clientInstanceId ? [] : [{ field: "clientInstanceId", code: "required" }]),
    ]);
  }
  await verifyRoomEditSession({
    boardId: params.boardId,
    objectId: params.objectId,
    actorId: params.actorId,
    clientInstanceId,
    editSessionId,
  });
  return { editSessionId, clientInstanceId };
}

/** Releases a session after a committed object mutation (best effort; TTL covers failures). */
export async function completeBoardObjectEditSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  editSessionId: string;
  clientInstanceId: string;
  reason: string;
}): Promise<void> {
  try {
    await releaseRoomEditSession({
      boardId: params.boardId,
      objectId: params.objectId,
      actorId: params.actorId,
      clientInstanceId: params.clientInstanceId,
      editSessionId: params.editSessionId,
      reason: params.reason,
    });
  } catch {
    logServerError("realtime.edit_session_release_failed", {
      boardId: params.boardId,
      objectId: params.objectId,
      reason: params.reason,
    });
  }
}

/** Cancels all active edit sessions for a board (archive/delete lifecycle). */
export async function cancelBoardEditSessions(params: {
  boardId: string;
  reason: string;
}): Promise<void> {
  try {
    await releaseAllRoomEditSessions({ boardId: params.boardId, reason: params.reason });
  } catch {
    logServerError("realtime.edit_session_cancel_all_failed", {
      boardId: params.boardId,
      reason: params.reason,
    });
  }
}

/** Loads the active edit summary for `/state`; degrades to an empty list on room errors. */
export async function loadBoardActiveEditSummary(boardId: string) {
  try {
    const summary = await listRoomEditSessions(boardId);
    return summary.sessions.map((session) => ({
      objectId: session.objectId,
      editSessionId: session.editSessionId,
      actorUserId: session.actorUserId,
      actorDisplayName: session.actorDisplayName,
      expiresAt: session.expiresAt,
    }));
  } catch {
    return [];
  }
}
