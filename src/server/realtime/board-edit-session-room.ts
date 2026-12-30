import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import {
  boardEditSessionSummarySchema,
  boardEditSessionViewSchema,
  type BoardEditSessionRenewView,
  type BoardEditSessionSummary,
  type BoardEditSessionView,
} from "@/domain/schemas/board-edit-session";
import {
  activeEditBusyError,
  editSessionExpiredError,
  serviceUnavailableError,
} from "@/server/http/api-errors";
import { callBoardRoomInternal, type BoardRoomInternalResult } from "./call-board-room-internal";

function toApiError<T>(result: Extract<BoardRoomInternalResult<T>, { ok: false }>): Error {
  if (!result.unavailable && result.code === API_ERROR_CODES.activeEditBusy) {
    return activeEditBusyError(undefined, result.message);
  }
  if (!result.unavailable && result.code === API_ERROR_CODES.editSessionExpired) {
    return editSessionExpiredError();
  }
  return serviceUnavailableError();
}

export async function acquireRoomEditSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  actorDisplayName: string;
  clientInstanceId: string;
  connectionId?: string;
  ttlMs?: number;
}): Promise<{ editSessionId: string; objectId: string; expiresAt: string }> {
  const result = await callBoardRoomInternal<unknown>({
    path: `/internal/boards/${encodeURIComponent(params.boardId)}/edit-sessions/acquire`,
    method: "POST",
    body: {
      objectId: params.objectId,
      actorId: params.actorId,
      actorDisplayName: params.actorDisplayName,
      clientInstanceId: params.clientInstanceId,
      ...(params.connectionId ? { connectionId: params.connectionId } : {}),
      ...(params.ttlMs === undefined ? {} : { ttlMs: params.ttlMs }),
    },
  });
  if (!result.ok) throw toApiError(result);
  const parsed = boardEditSessionViewSchema
    .partial({ objectRevision: true })
    .safeParse(result.data);
  if (!parsed.success) throw serviceUnavailableError();
  return {
    editSessionId: parsed.data.editSessionId,
    objectId: parsed.data.objectId,
    expiresAt: parsed.data.expiresAt,
  };
}

export async function renewRoomEditSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  clientInstanceId: string;
  editSessionId: string;
  connectionId?: string;
}): Promise<BoardEditSessionRenewView> {
  const result = await callBoardRoomInternal<unknown>({
    path: `/internal/boards/${encodeURIComponent(params.boardId)}/edit-sessions/renew`,
    method: "POST",
    body: {
      editSessionId: params.editSessionId,
      objectId: params.objectId,
      actorId: params.actorId,
      clientInstanceId: params.clientInstanceId,
      ...(params.connectionId ? { connectionId: params.connectionId } : {}),
    },
  });
  if (!result.ok) throw toApiError(result);
  const parsed = boardEditSessionViewSchema
    .partial({ objectRevision: true })
    .safeParse(result.data);
  if (!parsed.success) throw serviceUnavailableError();
  return { editSessionId: parsed.data.editSessionId, expiresAt: parsed.data.expiresAt };
}

export async function verifyRoomEditSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  clientInstanceId: string;
  editSessionId: string;
}): Promise<{ editSessionId: string; objectId: string; expiresAt: string }> {
  const result = await callBoardRoomInternal<unknown>({
    path: `/internal/boards/${encodeURIComponent(params.boardId)}/edit-sessions/verify`,
    method: "POST",
    body: {
      editSessionId: params.editSessionId,
      objectId: params.objectId,
      actorId: params.actorId,
      clientInstanceId: params.clientInstanceId,
    },
  });
  if (!result.ok) throw toApiError(result);
  const parsed = boardEditSessionViewSchema
    .partial({ objectRevision: true })
    .safeParse(result.data);
  if (!parsed.success) throw serviceUnavailableError();
  return {
    editSessionId: parsed.data.editSessionId,
    objectId: parsed.data.objectId,
    expiresAt: parsed.data.expiresAt,
  };
}

export async function releaseRoomEditSession(params: {
  boardId: string;
  objectId: string;
  actorId: string;
  clientInstanceId: string;
  editSessionId: string;
  reason?: string;
}): Promise<{ released: boolean; editSessionId: string }> {
  const result = await callBoardRoomInternal<{ released?: unknown; editSessionId?: unknown }>({
    path: `/internal/boards/${encodeURIComponent(params.boardId)}/edit-sessions/release`,
    method: "POST",
    body: {
      editSessionId: params.editSessionId,
      objectId: params.objectId,
      actorId: params.actorId,
      clientInstanceId: params.clientInstanceId,
      ...(params.reason ? { reason: params.reason } : {}),
    },
  });
  if (!result.ok) throw toApiError(result);
  return {
    released: result.data.released === true,
    editSessionId:
      typeof result.data.editSessionId === "string"
        ? result.data.editSessionId
        : params.editSessionId,
  };
}

export async function releaseAllRoomEditSessions(params: {
  boardId: string;
  reason?: string;
}): Promise<{ releasedCount: number; editSessionIds: string[] }> {
  const result = await callBoardRoomInternal<Record<string, unknown>>({
    path: `/internal/boards/${encodeURIComponent(params.boardId)}/edit-sessions/release-all`,
    method: "POST",
    body: { ...(params.reason ? { reason: params.reason } : {}) },
  });
  if (!result.ok) throw toApiError(result);
  const releasedCount =
    typeof result.data.releasedCount === "number" ? result.data.releasedCount : 0;
  const editSessionIds = Array.isArray(result.data.editSessionIds)
    ? result.data.editSessionIds.filter((id): id is string => typeof id === "string")
    : [];
  return { releasedCount, editSessionIds };
}

export async function listRoomEditSessions(boardId: string): Promise<BoardEditSessionSummary> {
  const result = await callBoardRoomInternal<unknown>({
    path: `/internal/boards/${encodeURIComponent(boardId)}/edit-sessions`,
    method: "GET",
  });
  if (!result.ok) throw toApiError(result);
  const parsed = boardEditSessionSummarySchema.safeParse(result.data);
  if (!parsed.success) throw serviceUnavailableError();
  return parsed.data;
}

export type { BoardEditSessionView };
