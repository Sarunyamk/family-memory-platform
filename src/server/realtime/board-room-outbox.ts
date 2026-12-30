import type { PrismaClient } from "@/generated/prisma/client";
import type { BoardRoomEventType } from "@/domain/constants/board-realtime";
import { BOARD_ROOM_EVENT_TYPES } from "@/domain/constants/board-realtime";
import type { DbClient } from "@/server/families/family-access";
import { logServerError, logServerInfo } from "@/server/observability/server-logger";
import { getBoardRoomConfig } from "./board-room-config";
import { publishBoardRoomEvent } from "./publish-board-room-event";

const OUTBOX_BATCH_LIMIT = 50;
const OUTBOX_STALE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

type ClaimedOutboxRow = {
  id: string;
  boardId: string;
  eventType: string;
  boardRevision: number;
  payload: unknown;
  attempts: number;
  createdAt: Date;
};

function isAllowedEventType(value: string): value is BoardRoomEventType {
  return (BOARD_ROOM_EVENT_TYPES as readonly string[]).includes(value);
}

function normalizePayload(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Appends one room event to the outbox. When called inside a mutation's Prisma
 * transaction set `failTransactionOnError: true` so a missing outbox row rolls
 * the whole mutation back; post-commit callers keep the default best-effort
 * behavior (never throw after commit). Also usable as a post-commit fallback
 * for flows that do not run in a transaction (reactions use the tx path).
 */
export async function enqueueBoardRoomOutboxEvent(params: {
  db: DbClient;
  boardId: string;
  eventType: BoardRoomEventType;
  boardRevision?: number;
  payload: Record<string, unknown>;
  failTransactionOnError?: boolean;
}): Promise<boolean> {
  if (!getBoardRoomConfig()) return false;
  try {
    let boardRevision = params.boardRevision;
    if (boardRevision === undefined) {
      const row = await params.db.board.findUnique({
        where: { id: params.boardId },
        select: { boardRevision: true },
      });
      boardRevision = row?.boardRevision ?? 0;
    }
    await params.db.boardRoomOutbox.create({
      data: {
        boardId: params.boardId,
        eventType: params.eventType,
        boardRevision,
        payload: params.payload as object,
      },
    });
    return true;
  } catch (error) {
    if (params.failTransactionOnError) throw error;
    logServerError("realtime.outbox_enqueue_failed", {
      boardId: params.boardId,
      eventType: params.eventType,
    });
    return false;
  }
}

/**
 * Publishes pending outbox rows for one board in creation order. Rows are
 * claimed with a short lease in a single statement; later rows are not claimed
 * while an earlier leased row is still pending, keeping per-board event order
 * across concurrent flushes. On failure the remaining claimed rows are released
 * for a later retry (order preserved).
 */
export async function flushBoardRoomOutboxForBoard(
  db: PrismaClient,
  boardId: string,
): Promise<{ published: number; failed: boolean }> {
  if (!getBoardRoomConfig()) return { published: 0, failed: false };
  let claimed: ClaimedOutboxRow[];
  try {
    claimed = await db.$queryRaw<ClaimedOutboxRow[]>`
      WITH candidate AS (
        SELECT o."id"
        FROM "board_room_outbox" AS o
        WHERE o."boardId" = ${boardId}::uuid
          AND (o."leaseUntil" IS NULL OR o."leaseUntil" < now())
          AND NOT EXISTS (
            SELECT 1 FROM "board_room_outbox" AS earlier
            WHERE earlier."boardId" = ${boardId}::uuid
              AND earlier."leaseUntil" IS NOT NULL
              AND earlier."leaseUntil" >= now()
              AND (earlier."createdAt", earlier."id") < (o."createdAt", o."id")
          )
        ORDER BY o."createdAt" ASC, o."id" ASC
        LIMIT ${OUTBOX_BATCH_LIMIT}
        FOR UPDATE
      )
      UPDATE "board_room_outbox" AS o
      SET "leaseUntil" = now() + interval '30 seconds',
          "attempts" = o."attempts" + 1
      FROM candidate
      WHERE o."id" = candidate."id"
      RETURNING o."id", o."boardId", o."eventType", o."boardRevision", o."payload", o."attempts", o."createdAt"
    `;
  } catch {
    logServerError("realtime.outbox_claim_failed", { boardId });
    return { published: 0, failed: true };
  }
  const rows = [...claimed].sort((a, b) => {
    const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.id.localeCompare(b.id);
  });
  let published = 0;
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row) continue;
    const eventType = row.eventType;
    if (!isAllowedEventType(eventType)) {
      await db.boardRoomOutbox.deleteMany({ where: { id: row.id } }).catch(() => undefined);
      continue;
    }
    const ok = await publishBoardRoomEvent({
      boardId: row.boardId,
      eventType,
      boardRevision: Number(row.boardRevision),
      payload: normalizePayload(row.payload),
    });
    if (ok) {
      await db.boardRoomOutbox.deleteMany({ where: { id: row.id } }).catch(() => undefined);
      published += 1;
      continue;
    }
    const remainingIds = rows.slice(index).map((item) => item.id);
    await db.boardRoomOutbox
      .updateMany({ where: { id: { in: remainingIds } }, data: { leaseUntil: null } })
      .catch(() => undefined);
    return { published, failed: true };
  }
  return { published, failed: false };
}

export type BoardRoomOutboxStatus = {
  pendingRows: number;
  pendingBoards: number;
  leasedRows: number;
  staleRows: number;
  oldestCreatedAt: string | null;
};

/** Lightweight ops metrics for the outbox queue (counts only, no payloads). */
export async function getBoardRoomOutboxStatus(db: PrismaClient): Promise<BoardRoomOutboxStatus> {
  const now = new Date();
  const staleCutoff = new Date(now.getTime() - OUTBOX_STALE_RETENTION_MS);
  const [pendingRows, leasedRows, staleRows, oldest, boardCount] = await Promise.all([
    db.boardRoomOutbox.count(),
    db.boardRoomOutbox.count({ where: { leaseUntil: { gt: now } } }),
    db.boardRoomOutbox.count({ where: { createdAt: { lt: staleCutoff } } }),
    db.boardRoomOutbox.findFirst({
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
    db.$queryRaw<Array<{ count: number }>>`
      SELECT count(DISTINCT "boardId")::int AS count FROM "board_room_outbox"
    `,
  ]);
  return {
    pendingRows,
    pendingBoards: Number(boardCount[0]?.count ?? 0),
    leasedRows,
    staleRows,
    oldestCreatedAt: oldest ? oldest.createdAt.toISOString() : null,
  };
}

export type OutboxMaintenanceResult = {
  boardsChecked: number;
  published: number;
  failedBoards: number;
  pendingRows: number;
  discardedStale: number;
};

/**
 * Retry hook for a scheduler (ops/cron) to flush every board with pending
 * outbox rows. Bounded to maxBoards per call; order per board is preserved by
 * flushBoardRoomOutboxForBoard. Rows older than the stale retention (7 days)
 * are discarded first so a permanently unreachable row cannot grow storage
 * forever; counts are logged without payloads or secrets.
 */
export async function flushAllPendingBoardOutbox(
  db: PrismaClient,
  options: { maxBoards?: number } = {},
): Promise<OutboxMaintenanceResult> {
  if (!getBoardRoomConfig()) {
    return {
      boardsChecked: 0,
      published: 0,
      failedBoards: 0,
      pendingRows: 0,
      discardedStale: 0,
    };
  }
  let discardedStale = 0;
  try {
    const cutoff = new Date(Date.now() - OUTBOX_STALE_RETENTION_MS);
    const deleted = await db.boardRoomOutbox.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });
    discardedStale = deleted.count;
  } catch {
    logServerError("realtime.outbox_stale_cleanup_failed");
  }
  const limit = Math.min(200, Math.max(1, options.maxBoards ?? 100));
  const pendingBoards = await db.$queryRaw<Array<{ boardId: string }>>`
    SELECT DISTINCT "boardId" FROM "board_room_outbox"
    ORDER BY "boardId" ASC
    LIMIT ${limit}
  `;
  let published = 0;
  let failedBoards = 0;
  for (const row of pendingBoards) {
    const result = await flushBoardRoomOutboxForBoard(db, row.boardId);
    published += result.published;
    if (result.failed) failedBoards += 1;
  }
  const pendingRows = await db.boardRoomOutbox.count();
  logServerInfo("realtime.outbox_maintenance_flush", {
    boardsChecked: pendingBoards.length,
    published,
    failedBoards,
    pendingRows,
    discardedStale,
  });
  return {
    boardsChecked: pendingBoards.length,
    published,
    failedBoards,
    pendingRows,
    discardedStale,
  };
}
