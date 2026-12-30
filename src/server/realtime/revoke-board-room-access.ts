import type { PrismaClient } from "@/generated/prisma/client";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import { logServerError } from "@/server/observability/server-logger";
import { getBoardRoomConfig } from "./board-room-config";

const REVOKE_TIMEOUT_MS = 3000;

export type RevokeBoardRoomAccessParams = {
  boardId: string;
  actorId?: string;
  sessionId?: string;
  all?: boolean;
  reason: string;
};

export type RevokeBoardRoomAccessResult = {
  closedCount: number;
  releasedSessionCount: number;
};

/**
 * Best-effort internal Worker call: closes matching room sockets and releases
 * edit sessions bound to them. Never throws after a committed DB mutation.
 */
export async function revokeBoardRoomAccess(
  params: RevokeBoardRoomAccessParams,
): Promise<RevokeBoardRoomAccessResult | null> {
  const config = getBoardRoomConfig();
  if (!config) return null;
  const body: Record<string, unknown> = { reason: params.reason };
  if (params.all) body.all = true;
  if (params.actorId) body.actorId = params.actorId;
  if (params.sessionId) body.sessionId = params.sessionId;
  if (!body.all && !body.actorId && !body.sessionId) return null;
  try {
    const response = await fetch(
      `${config.workerUrl}/internal/boards/${encodeURIComponent(params.boardId)}/revoke`,
      {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          authorization: `Bearer ${config.internalSecret}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
      },
    );
    const envelope = await readApiEnvelope<{
      closedCount?: unknown;
      releasedSessionCount?: unknown;
    }>(response);
    if (!envelope.ok) {
      logServerError("realtime.room_revoke_failed", {
        boardId: params.boardId,
        reason: params.reason,
      });
      return null;
    }
    return {
      closedCount: typeof envelope.data.closedCount === "number" ? envelope.data.closedCount : 0,
      releasedSessionCount:
        typeof envelope.data.releasedSessionCount === "number"
          ? envelope.data.releasedSessionCount
          : 0,
    };
  } catch {
    logServerError("realtime.room_revoke_unavailable", {
      boardId: params.boardId,
      reason: params.reason,
    });
    return null;
  }
}

/** Closes every room connection for a board (archive/delete lifecycle). */
export async function revokeBoardRoomConnectionsForBoard(
  boardId: string,
  reason: string,
): Promise<void> {
  await revokeBoardRoomAccess({ boardId, all: true, reason });
}

/** Closes one actor's sockets across every board in a family (membership/role changes). */
export async function revokeBoardRoomConnectionsForActorInFamily(params: {
  db: PrismaClient;
  familyId: string;
  actorId: string;
  reason: string;
}): Promise<void> {
  if (!getBoardRoomConfig()) return;
  try {
    const boards = await params.db.board.findMany({
      where: { familyId: params.familyId },
      select: { id: true },
    });
    await Promise.all(
      boards.map((board) =>
        revokeBoardRoomAccess({
          boardId: board.id,
          actorId: params.actorId,
          reason: params.reason,
        }),
      ),
    );
  } catch {
    logServerError("realtime.family_room_revoke_failed", {
      familyId: params.familyId,
      reason: params.reason,
    });
  }
}

/** Closes one session's sockets across all of a user's boards (sign-out/session revoke). */
export async function revokeBoardRoomConnectionsForSession(params: {
  db: PrismaClient;
  userId: string;
  sessionId: string;
  reason: string;
}): Promise<void> {
  if (!getBoardRoomConfig()) return;
  try {
    const boards = await params.db.board.findMany({
      where: { family: { memberships: { some: { userId: params.userId } } } },
      select: { id: true },
    });
    await Promise.all(
      boards.map((board) =>
        revokeBoardRoomAccess({
          boardId: board.id,
          sessionId: params.sessionId,
          reason: params.reason,
        }),
      ),
    );
  } catch {
    logServerError("realtime.session_room_revoke_failed", { reason: params.reason });
  }
}

/** Closes one user's sockets across all families/boards (account status changes). */
export async function revokeBoardRoomConnectionsForUser(params: {
  db: PrismaClient;
  userId: string;
  reason: string;
}): Promise<void> {
  if (!getBoardRoomConfig()) return;
  try {
    const boards = await params.db.board.findMany({
      where: { family: { memberships: { some: { userId: params.userId } } } },
      select: { id: true },
    });
    await Promise.all(
      boards.map((board) =>
        revokeBoardRoomAccess({
          boardId: board.id,
          actorId: params.userId,
          reason: params.reason,
        }),
      ),
    );
  } catch {
    logServerError("realtime.user_room_revoke_failed", { reason: params.reason });
  }
}
