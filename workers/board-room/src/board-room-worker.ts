/**
 * Our Roots board realtime room Worker + SQLite Durable Object (IT-014A
 * foundation). Self-contained ESM module so it can be uploaded directly as a
 * Cloudflare Worker module without additional bundling or runtime packages.
 *
 * Protocol source constants mirror src/domain/constants/board-realtime.ts;
 * a Vitest contract test keeps both copies aligned.
 */

export const BOARD_ROOM_PROTOCOL = "our-roots.board-room.v1";
export const BOARD_ROOM_TICKET_PREFIX = "v1";
export const BOARD_EDIT_SESSION_TTL_MS = 30_000;
export const BOARD_EDIT_SESSION_RENEW_INTERVAL_MS = 10_000;
export const BOARD_ROOM_EVENT_BUFFER_LIMIT = 500;
export const BOARD_ROOM_EVENT_BUFFER_TTL_MS = 10 * 60 * 1000;
export const BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES = 65_536;
export const BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND = 10;
export const BOARD_ROOM_PRESENCE_RATE_WINDOW_MS = 1_000;
export const BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND = 30;
export const BOARD_ROOM_COMMAND_RATE_LIMIT_BURST = 60;
export const BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS = 30_000;
export const BOARD_ROOM_EVENT_TYPES = [
  "object_created",
  "object_updated",
  "object_deleted",
  "reaction_changed",
  "edit_session_changed",
  "board_updated",
  "sheet_layout_updated",
  "board_archived",
  "board_unarchived",
  "board_deleted",
  "access_changed",
] as const;

export type BoardRoomEventType = (typeof BOARD_ROOM_EVENT_TYPES)[number];

const ERROR_MESSAGES = {
  UNAUTHENTICATED: "กรุณาเข้าสู่ระบบ",
  VALIDATION_FAILED: "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง",
  SNAPSHOT_EXPIRED: "ข้อมูลเรียลไทม์หมดอายุ กรุณาโหลดข้อมูลล่าสุดแล้วลองใหม่อีกครั้ง",
  NOT_FOUND: "ไม่พบรายการ",
  INPUT_TOO_LARGE: "ข้อมูลมีขนาดใหญ่เกินกำหนด",
  SERVICE_UNAVAILABLE: "บริการยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
  INTERNAL_ERROR: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
  ACTIVE_EDIT_BUSY: "วัตถุนี้กำลังถูกแก้ไขอยู่ กรุณารอให้บันทึกหรือยกเลิกก่อน",
  EDIT_SESSION_EXPIRED: "สิทธิ์แก้ไขวัตถุนี้หมดอายุหรือถูกยกเลิกแล้ว กรุณาเริ่มแก้ไขใหม่",
  RATE_LIMITED: "ส่งข้อมูลบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง",
} as const;

type ErrorCode = keyof typeof ERROR_MESSAGES;

type RoomSocket = WebSocket & {
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
};

interface DurableObjectStorageLike {
  sql: {
    exec<T = Record<string, unknown>>(query: string, ...bindings: unknown[]): Iterable<T>;
  };
  setAlarm?(scheduledTime: number): Promise<void> | void;
  deleteAlarm?(): Promise<void> | void;
}

interface DurableObjectStateLike {
  storage: DurableObjectStorageLike;
  blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
  acceptWebSocket(socket: RoomSocket): void;
  getWebSockets(): RoomSocket[];
}

interface DurableObjectNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
}

export interface BoardRoomWorkerEnv {
  BOARD_ROOM: DurableObjectNamespaceLike;
  ROOM_TICKET_SECRET: string;
  ROOM_INTERNAL_SECRET: string;
  /** Optional Next app origin for the scheduled outbox maintenance call. */
  ROOM_APP_URL?: string;
  /** Optional Bearer secret for the scheduled export artifact cleanup hook. */
  EXPORT_CLEANUP_SECRET?: string;
}

export type ScheduledOutboxFlushResult = {
  attempted: boolean;
  ok: boolean;
  status: number;
};

async function callScheduledInternalEndpoint(
  env: BoardRoomWorkerEnv,
  path: string,
  bearerSecret: string | undefined,
  fetchFn: typeof fetch,
): Promise<ScheduledOutboxFlushResult> {
  const appUrl = env.ROOM_APP_URL?.trim();
  const secret = bearerSecret?.trim();
  if (!appUrl || !secret) {
    return { attempted: false, ok: false, status: 0 };
  }
  try {
    const response = await fetchFn(`${appUrl.replace(/\/+$/, "")}${path}`, {
      method: "POST",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${secret}`,
      },
    });
    return { attempted: true, ok: response.ok, status: response.status };
  } catch {
    return { attempted: true, ok: false, status: 0 };
  }
}

/**
 * Cron entrypoint helper: calls the Next internal outbox flush endpoint with
 * the existing internal secret. No-op until ROOM_APP_URL + internal secret are
 * configured (dev worker leaves ROOM_APP_URL unset; production supplies the
 * deployed app origin).
 */
export async function runScheduledOutboxFlush(
  env: BoardRoomWorkerEnv,
  fetchFn: typeof fetch = fetch,
): Promise<ScheduledOutboxFlushResult> {
  return callScheduledInternalEndpoint(
    env,
    "/api/internal/realtime/outbox/flush",
    env.ROOM_INTERNAL_SECRET,
    fetchFn,
  );
}

/**
 * Cron entrypoint helper: calls the Next internal export cleanup hook with its
 * dedicated Bearer secret. No-op until ROOM_APP_URL + EXPORT_CLEANUP_SECRET
 * are configured on the Worker.
 */
export async function runScheduledExportCleanup(
  env: BoardRoomWorkerEnv,
  fetchFn: typeof fetch = fetch,
): Promise<ScheduledOutboxFlushResult> {
  return callScheduledInternalEndpoint(
    env,
    "/api/internal/exports/cleanup",
    env.EXPORT_CLEANUP_SECRET,
    fetchFn,
  );
}

declare const WebSocketPair: {
  new (): { 0: RoomSocket; 1: RoomSocket };
};

type EventRow = {
  sequence: number;
  board_revision: number;
  event_type: string;
  payload_json: string;
  emitted_at: string;
  emitted_at_ms: number;
};

type EditSessionRow = {
  id: string;
  object_id: string;
  actor_id: string;
  actor_display_name: string;
  client_instance_id: string;
  connection_id: string | null;
  acquired_at: number;
  expires_at: number;
  released_at: number | null;
  release_reason: string | null;
  ttl_ms: number;
};

type PresenceCursor = { x: number; y: number };

type SocketAttachment = {
  actorId: string;
  sessionId: string;
  ticketId: string;
  cid: string;
  connectedAt: number;
  displayName: string;
  avatarUrl: string | null;
  authExp: number;
  selectionObjectId: string | null;
  cursor: PresenceCursor | null;
  presenceUpdatedAt: string;
  presenceWindowStart: number;
  presenceWindowCount: number;
  commandTokens?: number;
  commandTokensUpdatedAt?: number;
};

const EDIT_SESSION_COLUMNS =
  "id, object_id, actor_id, actor_display_name, client_instance_id, connection_id, acquired_at, expires_at, released_at, release_reason, ttl_ms";

const MAX_INTERNAL_BODY_BYTES = 16_384;
const MIN_EDIT_SESSION_TTL_MS = 100;
const MAX_EDIT_SESSION_TTL_MS = 60_000;

type MetaRow = { value: string };

type RoomEvent = {
  boardId: string;
  sequence: number;
  boardRevision: number;
  eventType: BoardRoomEventType;
  emittedAt: string;
  payload: Record<string, unknown>;
};

type RoomTicketPayload = {
  v: 1;
  jti: string;
  boardId: string;
  familyId: string;
  userId: string;
  sessionId: string;
  displayName: string;
  avatarUrl: string | null;
  iat: number;
  exp: number;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_WS_MESSAGE_BYTES = 4096;

export function isUuidString(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(value)) return null;
  const padded =
    value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}

function encodeText(value: string): Uint8Array<ArrayBuffer> {
  const encoded = new TextEncoder().encode(value);
  const copy = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  copy.set(encoded);
  return copy;
}

function decodeText(value: Uint8Array): string {
  return new TextDecoder().decode(value);
}

export function formatRoomCursor(epoch: string, sequence: number): string {
  return `${epoch}:${sequence}`;
}

export function parseRoomCursor(cursor: string): { epoch: string; sequence: number } | null {
  const match = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):(\d+)$/i.exec(
    cursor,
  );
  if (!match) return null;
  const epoch = match[1];
  const sequenceText = match[2];
  if (!epoch || sequenceText === undefined) return null;
  const sequence = Number(sequenceText);
  if (!Number.isSafeInteger(sequence) || sequence < 0) return null;
  return { epoch, sequence };
}

function isValidTicketPayload(value: unknown): value is RoomTicketPayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    record.v === 1 &&
    typeof record.jti === "string" &&
    isUuidString(record.jti) &&
    typeof record.boardId === "string" &&
    isUuidString(record.boardId) &&
    typeof record.familyId === "string" &&
    isUuidString(record.familyId) &&
    typeof record.userId === "string" &&
    isUuidString(record.userId) &&
    typeof record.sessionId === "string" &&
    isUuidString(record.sessionId) &&
    typeof record.displayName === "string" &&
    record.displayName.trim().length > 0 &&
    record.displayName.length <= 120 &&
    (record.avatarUrl === null ||
      (typeof record.avatarUrl === "string" && isAvatarUrl(record.avatarUrl))) &&
    typeof record.iat === "number" &&
    Number.isInteger(record.iat) &&
    record.iat >= 0 &&
    typeof record.exp === "number" &&
    Number.isInteger(record.exp) &&
    record.exp > record.iat
  );
}

export type TicketVerificationResult =
  { ok: true; payload: RoomTicketPayload } | { ok: false; code: "UNAUTHENTICATED" };

/** Verifies signature, exact board binding, and expiry using WebCrypto HMAC. */
export async function verifyRoomTicketToken(params: {
  token: string;
  secret: string;
  nowSeconds: number;
  expectedBoardId: string;
}): Promise<TicketVerificationResult> {
  const { token, secret, nowSeconds, expectedBoardId } = params;
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, code: "UNAUTHENTICATED" };
  const [prefix, payloadPart, signaturePart] = parts;
  if (prefix !== BOARD_ROOM_TICKET_PREFIX || !payloadPart || !signaturePart) {
    return { ok: false, code: "UNAUTHENTICATED" };
  }
  if (!secret) return { ok: false, code: "UNAUTHENTICATED" };
  const signatureBytes = base64UrlToBytes(signaturePart);
  const payloadBytes = base64UrlToBytes(payloadPart);
  if (!signatureBytes || !payloadBytes) return { ok: false, code: "UNAUTHENTICATED" };
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encodeText(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encodeText(`${prefix}.${payloadPart}`),
    );
    if (!valid) return { ok: false, code: "UNAUTHENTICATED" };
  } catch {
    return { ok: false, code: "UNAUTHENTICATED" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeText(payloadBytes));
  } catch {
    return { ok: false, code: "UNAUTHENTICATED" };
  }
  if (!isValidTicketPayload(parsed)) return { ok: false, code: "UNAUTHENTICATED" };
  if (parsed.boardId !== expectedBoardId) return { ok: false, code: "UNAUTHENTICATED" };
  if (parsed.exp <= nowSeconds) return { ok: false, code: "UNAUTHENTICATED" };
  return { ok: true, payload: parsed };
}

function jsonRequestId(): string {
  return crypto.randomUUID();
}

function jsonResponse(
  status: number,
  payload: Record<string, unknown>,
  requestId: string,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...(extraHeaders ?? {}),
    },
  });
}

function successEnvelope(data: unknown, requestId: string): Record<string, unknown> {
  return { ok: true, data, requestId };
}

function errorEnvelope(
  code: ErrorCode,
  requestId: string,
  message: string = ERROR_MESSAGES[code],
): Record<string, unknown> {
  return { ok: false, error: { code, message }, requestId };
}

function errorResponse(
  status: number,
  code: ErrorCode,
  requestId: string,
  message?: string,
): Response {
  return jsonResponse(status, errorEnvelope(code, requestId, message), requestId);
}

async function secretsEqual(provided: string, expected: string): Promise<boolean> {
  if (!provided || !expected) return false;
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encodeText(provided)),
    crypto.subtle.digest("SHA-256", encodeText(expected)),
  ]);
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return diff === 0;
}

function isAllowedEventType(value: unknown): value is BoardRoomEventType {
  return typeof value === "string" && (BOARD_ROOM_EVENT_TYPES as readonly string[]).includes(value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const AVATAR_HTTP_PATTERN = /^https?:\/\/[^\s"')]+$/;
const AVATAR_DATA_PNG_PATTERN = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

function isAvatarUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 1024 &&
    (AVATAR_HTTP_PATTERN.test(value) || AVATAR_DATA_PNG_PATTERN.test(value))
  );
}

function isPresenceCursor(value: unknown): value is PresenceCursor {
  if (!isPlainRecord(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes("x") || !keys.includes("y")) return false;
  return (
    typeof value.x === "number" &&
    Number.isFinite(value.x) &&
    value.x >= 0 &&
    value.x <= 1 &&
    typeof value.y === "number" &&
    Number.isFinite(value.y) &&
    value.y >= 0 &&
    value.y <= 1
  );
}

function isSocketAttachment(value: unknown): value is SocketAttachment {
  if (!isPlainRecord(value)) return false;
  return (
    typeof value.actorId === "string" &&
    isUuidString(value.actorId) &&
    typeof value.sessionId === "string" &&
    isUuidString(value.sessionId) &&
    typeof value.ticketId === "string" &&
    isUuidString(value.ticketId) &&
    typeof value.cid === "string" &&
    isUuidString(value.cid) &&
    typeof value.connectedAt === "number" &&
    Number.isFinite(value.connectedAt) &&
    typeof value.displayName === "string" &&
    value.displayName.trim().length > 0 &&
    (value.avatarUrl === undefined || value.avatarUrl === null || isAvatarUrl(value.avatarUrl)) &&
    typeof value.authExp === "number" &&
    Number.isFinite(value.authExp) &&
    (value.selectionObjectId === null ||
      (typeof value.selectionObjectId === "string" && isUuidString(value.selectionObjectId))) &&
    (value.cursor === undefined || value.cursor === null || isPresenceCursor(value.cursor)) &&
    typeof value.presenceUpdatedAt === "string" &&
    typeof value.presenceWindowStart === "number" &&
    Number.isFinite(value.presenceWindowStart) &&
    typeof value.presenceWindowCount === "number" &&
    Number.isFinite(value.presenceWindowCount) &&
    (value.commandTokens === undefined ||
      (typeof value.commandTokens === "number" &&
        Number.isFinite(value.commandTokens) &&
        value.commandTokens >= 0 &&
        value.commandTokens <= BOARD_ROOM_COMMAND_RATE_LIMIT_BURST)) &&
    (value.commandTokensUpdatedAt === undefined ||
      (typeof value.commandTokensUpdatedAt === "number" &&
        Number.isFinite(value.commandTokensUpdatedAt)))
  );
}

export type CommandRateBucket = {
  tokens: number;
  updatedAt: number;
};

export function resolveCommandRateBucket(
  attachment: { commandTokens?: number; commandTokensUpdatedAt?: number },
  nowMs: number,
): CommandRateBucket {
  const tokens =
    typeof attachment.commandTokens === "number" && Number.isFinite(attachment.commandTokens)
      ? Math.min(BOARD_ROOM_COMMAND_RATE_LIMIT_BURST, Math.max(0, attachment.commandTokens))
      : BOARD_ROOM_COMMAND_RATE_LIMIT_BURST;
  const updatedAt =
    typeof attachment.commandTokensUpdatedAt === "number" &&
    Number.isFinite(attachment.commandTokensUpdatedAt)
      ? attachment.commandTokensUpdatedAt
      : nowMs;
  return { tokens, updatedAt };
}

/**
 * Per-connection token bucket (30 commands/second, burst 60). Rejected
 * messages leave the bucket untouched so no attachment write happens while a
 * connection is flooding; an allowed message consumes one token.
 */
export function consumeCommandRateToken(
  bucket: CommandRateBucket,
  nowMs: number,
): { allowed: boolean; bucket: CommandRateBucket } {
  const elapsedMs = Math.max(0, nowMs - bucket.updatedAt);
  const refilled = Math.min(
    BOARD_ROOM_COMMAND_RATE_LIMIT_BURST,
    bucket.tokens + (elapsedMs * BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND) / 1000,
  );
  if (refilled < 1) return { allowed: false, bucket };
  return { allowed: true, bucket: { tokens: refilled - 1, updatedAt: nowMs } };
}

/** Durable Object: one SQLite-backed room per boardId. */
export class BoardRoom {
  private readonly ctx: DurableObjectStateLike;
  private readonly env: BoardRoomWorkerEnv;

  constructor(ctx: DurableObjectStateLike, env: BoardRoomWorkerEnv) {
    this.ctx = ctx;
    this.env = env;
    this.ctx.blockConcurrencyWhile(async () => {
      this.ensureSchema();
    });
  }

  private ensureSchema(): void {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS events (
        sequence INTEGER PRIMARY KEY,
        board_revision INTEGER NOT NULL,
        event_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        emitted_at TEXT NOT NULL,
        emitted_at_ms INTEGER NOT NULL
      )
    `);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS edit_sessions (
        id TEXT PRIMARY KEY,
        object_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        actor_display_name TEXT NOT NULL,
        client_instance_id TEXT NOT NULL,
        connection_id TEXT,
        acquired_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        released_at INTEGER,
        release_reason TEXT,
        ttl_ms INTEGER NOT NULL
      )
    `);
    const editSessionColumns = Array.from(
      this.ctx.storage.sql.exec<{ name: string }>("PRAGMA table_info(edit_sessions)"),
    );
    if (!editSessionColumns.some((column) => column.name === "connection_id")) {
      this.ctx.storage.sql.exec("ALTER TABLE edit_sessions ADD COLUMN connection_id TEXT");
    }
    this.ctx.storage.sql.exec(
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_edit_sessions_active_object ON edit_sessions(object_id) WHERE released_at IS NULL",
    );
    this.ctx.storage.sql.exec(
      "INSERT OR IGNORE INTO meta (key, value) VALUES ('epoch', ?)",
      crypto.randomUUID(),
    );
    this.ctx.storage.sql.exec("INSERT OR IGNORE INTO meta (key, value) VALUES ('sequence', '0')");
  }

  private readMeta(key: string): string | null {
    const rows = Array.from(
      this.ctx.storage.sql.exec<MetaRow>("SELECT value FROM meta WHERE key = ?", key),
    );
    return rows[0]?.value ?? null;
  }

  private writeMeta(key: string, value: string): void {
    this.ctx.storage.sql.exec(
      "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      key,
      value,
    );
  }

  private currentEpoch(): string {
    const epoch = this.readMeta("epoch");
    if (!epoch) throw new Error("room epoch missing");
    return epoch;
  }

  private currentSequence(): number {
    return Number(this.readMeta("sequence") ?? "0");
  }

  private ensureBoardId(boardId: string): void {
    const existing = this.readMeta("board_id");
    if (existing === null) {
      this.writeMeta("board_id", boardId);
      return;
    }
    if (existing !== boardId) throw new Error("room board mismatch");
  }

  private currentBoardId(): string {
    const boardId = this.readMeta("board_id");
    if (!boardId) throw new Error("room board missing");
    return boardId;
  }

  private eventFromRow(row: EventRow): RoomEvent {
    let payload: Record<string, unknown> = {};
    try {
      const parsed: unknown = JSON.parse(row.payload_json);
      if (isPlainRecord(parsed)) payload = parsed;
    } catch {
      payload = {};
    }
    return {
      boardId: this.currentBoardId(),
      sequence: Number(row.sequence),
      boardRevision: Number(row.board_revision),
      eventType: row.event_type as BoardRoomEventType,
      emittedAt: row.emitted_at,
      payload,
    };
  }

  private pruneEvents(nowMs: number): void {
    const cutoff = nowMs - BOARD_ROOM_EVENT_BUFFER_TTL_MS;
    this.ctx.storage.sql.exec("DELETE FROM events WHERE emitted_at_ms < ?", cutoff);
    this.ctx.storage.sql.exec(
      "DELETE FROM events WHERE sequence NOT IN (SELECT sequence FROM events ORDER BY sequence DESC LIMIT ?)",
      BOARD_ROOM_EVENT_BUFFER_LIMIT,
    );
  }

  private broadcast(message: Record<string, unknown>): void {
    const text = JSON.stringify(message);
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(text);
      } catch {
        // Closed sockets are pruned by the runtime; keep broadcasting to others.
      }
    }
  }

  private appendEvent(input: {
    eventType: BoardRoomEventType;
    boardRevision: number;
    payload: Record<string, unknown>;
  }): RoomEvent {
    const sequence = this.currentSequence() + 1;
    const nowMs = Date.now();
    const emittedAt = new Date(nowMs).toISOString();
    const payloadJson = JSON.stringify(input.payload);
    this.ctx.storage.sql.exec(
      "INSERT INTO events (sequence, board_revision, event_type, payload_json, emitted_at, emitted_at_ms) VALUES (?, ?, ?, ?, ?, ?)",
      sequence,
      input.boardRevision,
      input.eventType,
      payloadJson,
      emittedAt,
      nowMs,
    );
    this.writeMeta("sequence", String(sequence));
    this.pruneEvents(nowMs);
    const event: RoomEvent = {
      boardId: this.currentBoardId(),
      sequence,
      boardRevision: input.boardRevision,
      eventType: input.eventType,
      emittedAt,
      payload: input.payload,
    };
    this.broadcast({ type: "event", event });
    return event;
  }

  private readReplay(cursorParam: string):
    | {
        ok: true;
        epoch: string;
        sequence: number;
        cursor: string;
        replayed: RoomEvent[];
      }
    | { ok: false; code: ErrorCode } {
    if (!cursorParam) return { ok: false, code: "VALIDATION_FAILED" };
    const parsed = parseRoomCursor(cursorParam);
    if (!parsed) return { ok: false, code: "SNAPSHOT_EXPIRED" };
    const epoch = this.currentEpoch();
    if (parsed.epoch !== epoch) return { ok: false, code: "SNAPSHOT_EXPIRED" };
    const sequence = this.currentSequence();
    if (parsed.sequence > sequence) return { ok: false, code: "SNAPSHOT_EXPIRED" };
    const rows = Array.from(
      this.ctx.storage.sql.exec<EventRow>(
        "SELECT sequence, board_revision, event_type, payload_json, emitted_at, emitted_at_ms FROM events WHERE sequence > ? ORDER BY sequence ASC",
        parsed.sequence,
      ),
    );
    const expectedCount = sequence - parsed.sequence;
    if (rows.length !== expectedCount) return { ok: false, code: "SNAPSHOT_EXPIRED" };
    for (let index = 0; index < rows.length; index += 1) {
      if (Number(rows[index]?.sequence) !== parsed.sequence + index + 1) {
        return { ok: false, code: "SNAPSHOT_EXPIRED" };
      }
    }
    return {
      ok: true,
      epoch,
      sequence,
      cursor: formatRoomCursor(epoch, sequence),
      replayed: rows.map((row) => this.eventFromRow(row)),
    };
  }

  private sweepExpiredSessions(nowMs: number, objectId?: string): void {
    if (objectId) {
      this.ctx.storage.sql.exec(
        "UPDATE edit_sessions SET released_at = ?, release_reason = 'expired' WHERE object_id = ? AND released_at IS NULL AND expires_at <= ?",
        nowMs,
        objectId,
        nowMs,
      );
      return;
    }
    this.ctx.storage.sql.exec(
      "UPDATE edit_sessions SET released_at = ?, release_reason = 'expired' WHERE released_at IS NULL AND expires_at <= ?",
      nowMs,
      nowMs,
    );
  }

  private getEditSessionRow(sessionId: string): EditSessionRow | null {
    const rows = Array.from(
      this.ctx.storage.sql.exec<EditSessionRow>(
        `SELECT ${EDIT_SESSION_COLUMNS} FROM edit_sessions WHERE id = ?`,
        sessionId,
      ),
    );
    return rows[0] ?? null;
  }

  private listActiveEditSessionRows(nowMs: number): EditSessionRow[] {
    this.sweepExpiredSessions(nowMs);
    return Array.from(
      this.ctx.storage.sql.exec<EditSessionRow>(
        `SELECT ${EDIT_SESSION_COLUMNS} FROM edit_sessions WHERE released_at IS NULL AND expires_at > ? ORDER BY object_id ASC`,
        nowMs,
      ),
    );
  }

  private readSocketAttachment(socket: RoomSocket): SocketAttachment | null {
    try {
      const raw = socket.deserializeAttachment();
      if (!isSocketAttachment(raw)) return null;
      return { ...raw, avatarUrl: raw.avatarUrl ?? null, cursor: raw.cursor ?? null };
    } catch {
      return null;
    }
  }

  private writeSocketAttachment(socket: RoomSocket, attachment: SocketAttachment): void {
    try {
      socket.serializeAttachment(attachment);
    } catch {
      // Closed sockets keep their last attachment; disconnect handlers are idempotent.
    }
  }

  private listSocketEntries(): Array<{ socket: RoomSocket; attachment: SocketAttachment }> {
    const entries: Array<{ socket: RoomSocket; attachment: SocketAttachment }> = [];
    for (const socket of this.ctx.getWebSockets()) {
      const attachment = this.readSocketAttachment(socket);
      if (attachment) entries.push({ socket, attachment });
    }
    return entries;
  }

  private presenceFromAttachment(attachment: SocketAttachment) {
    return {
      actorUserId: attachment.actorId,
      actorDisplayName: attachment.displayName,
      actorAvatarUrl: attachment.avatarUrl ?? null,
      cid: attachment.cid,
      selectionObjectId: attachment.selectionObjectId,
      cursor: attachment.cursor ?? null,
      updatedAt: attachment.presenceUpdatedAt,
    };
  }

  private broadcastToAllExcept(message: Record<string, unknown>, exceptCid: string): void {
    const text = JSON.stringify(message);
    for (const socket of this.ctx.getWebSockets()) {
      const attachment = this.readSocketAttachment(socket);
      if (attachment?.cid === exceptCid) continue;
      try {
        socket.send(text);
      } catch {
        // Ignore send failures on closing sockets.
      }
    }
  }

  private releaseSessionsForConnection(cid: string, reason: string): number {
    const nowMs = Date.now();
    const rows = Array.from(
      this.ctx.storage.sql.exec<EditSessionRow>(
        `SELECT ${EDIT_SESSION_COLUMNS} FROM edit_sessions WHERE connection_id = ? AND released_at IS NULL`,
        cid,
      ),
    );
    let releasedCount = 0;
    for (const row of rows) {
      this.ctx.storage.sql.exec(
        "UPDATE edit_sessions SET released_at = ?, release_reason = ? WHERE id = ? AND released_at IS NULL",
        nowMs,
        reason.slice(0, 40),
        row.id,
      );
      const updated = this.getEditSessionRow(row.id);
      if (updated) this.emitEditSessionChanged("released", updated);
      releasedCount += 1;
    }
    return releasedCount;
  }

  private closeRevokedSocket(
    socket: RoomSocket,
    attachment: SocketAttachment,
    reason: string,
  ): number {
    const releasedCount = this.releaseSessionsForConnection(attachment.cid, reason);
    this.broadcast({ type: "presence_left", cid: attachment.cid });
    try {
      socket.close(4001, reason.slice(0, 40));
    } catch {
      // Socket already closed.
    }
    return releasedCount;
  }

  private handleSocketDisconnect(socket: RoomSocket, reason: string): void {
    const attachment = this.readSocketAttachment(socket);
    if (!attachment) return;
    this.releaseSessionsForConnection(attachment.cid, reason);
    this.broadcast({ type: "presence_left", cid: attachment.cid });
    this.ensureAuthAlarm();
  }

  private ensureAuthAlarm(): void {
    const setAlarm = this.ctx.storage.setAlarm;
    if (!setAlarm) return;
    const entries = this.listSocketEntries();
    if (entries.length === 0) {
      try {
        const deleted = this.ctx.storage.deleteAlarm?.();
        void Promise.resolve(deleted).catch(() => undefined);
      } catch {
        // Ignore alarm failures on shutdown.
      }
      return;
    }
    const earliestMs = Math.min(...entries.map((entry) => entry.attachment.authExp * 1000));
    const scheduled = Math.max(Date.now() + 1000, earliestMs);
    try {
      void Promise.resolve(setAlarm.call(this.ctx.storage, scheduled)).catch(() => undefined);
    } catch {
      // Ignore alarm failures; auth expiry is also checked on message handling.
    }
  }

  async alarm(): Promise<void> {
    const nowSeconds = Math.floor(Date.now() / 1000);
    for (const entry of this.listSocketEntries()) {
      if (entry.attachment.authExp <= nowSeconds) {
        this.closeRevokedSocket(entry.socket, entry.attachment, "auth_expired");
      }
    }
    this.ensureAuthAlarm();
  }

  private currentBoardRevision(): number {
    const rows = Array.from(
      this.ctx.storage.sql.exec<{ board_revision: number }>(
        "SELECT board_revision FROM events ORDER BY sequence DESC LIMIT 1",
      ),
    );
    return Number(rows[0]?.board_revision ?? 0);
  }

  private toEditSessionSummary(row: EditSessionRow) {
    return {
      objectId: row.object_id,
      editSessionId: row.id,
      actorUserId: row.actor_id,
      actorDisplayName: row.actor_display_name,
      expiresAt: new Date(row.expires_at).toISOString(),
    };
  }

  private emitEditSessionChanged(state: "active" | "released", row: EditSessionRow): void {
    const payload: Record<string, unknown> = {
      objectId: row.object_id,
      editSessionId: row.id,
      state,
      actorUserId: row.actor_id,
      actorDisplayName: row.actor_display_name,
      clientInstanceId: row.client_instance_id,
      expiresAt: new Date(row.expires_at).toISOString(),
    };
    if (state === "released" && row.release_reason) payload.releaseReason = row.release_reason;
    this.appendEvent({
      eventType: "edit_session_changed",
      boardRevision: this.currentBoardRevision(),
      payload,
    });
  }

  private async readInternalBody(
    request: Request,
    requestId: string,
  ): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
    const rawBody = await request.text();
    if (encodeText(rawBody).byteLength > MAX_INTERNAL_BODY_BYTES) {
      return { ok: false, response: errorResponse(413, "INPUT_TOO_LARGE", requestId) };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return { ok: false, response: errorResponse(400, "VALIDATION_FAILED", requestId) };
    }
    if (!isPlainRecord(parsed)) {
      return { ok: false, response: errorResponse(400, "VALIDATION_FAILED", requestId) };
    }
    return { ok: true, body: parsed };
  }

  private async handleEditSessions(
    request: Request,
    requestId: string,
    pathname: string,
  ): Promise<Response> {
    const nowMs = Date.now();
    if (pathname === "/edit-sessions") {
      if (request.method !== "GET") {
        return errorResponse(405, "VALIDATION_FAILED", requestId);
      }
      const sessions = this.listActiveEditSessionRows(nowMs).map((row) =>
        this.toEditSessionSummary(row),
      );
      return jsonResponse(200, successEnvelope({ sessions }, requestId), requestId);
    }
    if (request.method !== "POST") {
      return errorResponse(405, "VALIDATION_FAILED", requestId);
    }
    const parsedBody = await this.readInternalBody(request, requestId);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.body;
    const action = pathname.slice("/edit-sessions/".length);

    if (action === "acquire") {
      const { objectId, actorId, actorDisplayName, clientInstanceId, ttlMs, connectionId } = body;
      if (
        typeof objectId !== "string" ||
        !isUuidString(objectId) ||
        typeof actorId !== "string" ||
        !isUuidString(actorId) ||
        typeof clientInstanceId !== "string" ||
        !isUuidString(clientInstanceId) ||
        typeof actorDisplayName !== "string" ||
        actorDisplayName.trim().length === 0 ||
        actorDisplayName.length > 120 ||
        (connectionId !== undefined &&
          (typeof connectionId !== "string" || !isUuidString(connectionId)))
      ) {
        return errorResponse(400, "VALIDATION_FAILED", requestId);
      }
      if (typeof connectionId === "string") {
        const matchingSocket = this.listSocketEntries().find(
          (entry) => entry.attachment.cid === connectionId,
        );
        if (!matchingSocket || matchingSocket.attachment.actorId !== actorId) {
          return errorResponse(409, "EDIT_SESSION_EXPIRED", requestId);
        }
      }
      const requestedTtl =
        typeof ttlMs === "number" && Number.isInteger(ttlMs) ? ttlMs : BOARD_EDIT_SESSION_TTL_MS;
      const ttlMsValue = Math.min(
        MAX_EDIT_SESSION_TTL_MS,
        Math.max(MIN_EDIT_SESSION_TTL_MS, requestedTtl),
      );
      this.sweepExpiredSessions(nowMs, objectId);
      const active = Array.from(
        this.ctx.storage.sql.exec<EditSessionRow>(
          `SELECT ${EDIT_SESSION_COLUMNS} FROM edit_sessions WHERE object_id = ? AND released_at IS NULL LIMIT 1`,
          objectId,
        ),
      )[0];
      if (active) {
        return errorResponse(
          409,
          "ACTIVE_EDIT_BUSY",
          requestId,
          `วัตถุนี้กำลังถูกแก้ไขโดย ${active.actor_display_name} อยู่ กรุณารอให้บันทึกหรือยกเลิกก่อน`,
        );
      }
      const sessionId = crypto.randomUUID();
      const expiresAt = nowMs + ttlMsValue;
      this.ctx.storage.sql.exec(
        "INSERT INTO edit_sessions (id, object_id, actor_id, actor_display_name, client_instance_id, connection_id, acquired_at, expires_at, released_at, release_reason, ttl_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)",
        sessionId,
        objectId,
        actorId,
        actorDisplayName.trim(),
        clientInstanceId,
        typeof connectionId === "string" ? connectionId : null,
        nowMs,
        expiresAt,
        ttlMsValue,
      );
      const row = this.getEditSessionRow(sessionId);
      if (!row) return errorResponse(500, "INTERNAL_ERROR", requestId);
      this.emitEditSessionChanged("active", row);
      return jsonResponse(
        200,
        successEnvelope(
          { editSessionId: sessionId, objectId, expiresAt: new Date(expiresAt).toISOString() },
          requestId,
        ),
        requestId,
      );
    }

    if (action === "renew" || action === "release" || action === "verify") {
      const { editSessionId, objectId, actorId, clientInstanceId } = body;
      if (
        typeof editSessionId !== "string" ||
        !isUuidString(editSessionId) ||
        typeof objectId !== "string" ||
        !isUuidString(objectId) ||
        typeof actorId !== "string" ||
        !isUuidString(actorId) ||
        typeof clientInstanceId !== "string" ||
        !isUuidString(clientInstanceId)
      ) {
        return errorResponse(400, "VALIDATION_FAILED", requestId);
      }
      const row = this.getEditSessionRow(editSessionId);
      const matches =
        row !== null &&
        row.object_id === objectId &&
        row.actor_id === actorId &&
        row.client_instance_id === clientInstanceId;
      if (action === "release") {
        if (!matches) {
          return jsonResponse(
            200,
            successEnvelope({ released: false, editSessionId }, requestId),
            requestId,
          );
        }
        const reasonRaw = typeof body.reason === "string" ? body.reason.trim() : "released";
        const reason = reasonRaw.slice(0, 40) || "released";
        if (row.released_at === null) {
          this.ctx.storage.sql.exec(
            "UPDATE edit_sessions SET released_at = ?, release_reason = ? WHERE id = ? AND released_at IS NULL",
            nowMs,
            reason,
            editSessionId,
          );
          const updated = this.getEditSessionRow(editSessionId);
          if (updated) this.emitEditSessionChanged("released", updated);
        }
        return jsonResponse(
          200,
          successEnvelope({ released: true, editSessionId }, requestId),
          requestId,
        );
      }
      const active = matches && row !== null && row.released_at === null && row.expires_at > nowMs;
      if (!active) {
        if (matches && row !== null && row.released_at === null && row.expires_at <= nowMs) {
          this.ctx.storage.sql.exec(
            "UPDATE edit_sessions SET released_at = ?, release_reason = 'expired' WHERE id = ? AND released_at IS NULL",
            nowMs,
            editSessionId,
          );
        }
        return errorResponse(409, "EDIT_SESSION_EXPIRED", requestId);
      }
      if (action === "verify") {
        return jsonResponse(
          200,
          successEnvelope(
            { editSessionId, objectId, expiresAt: new Date(row.expires_at).toISOString() },
            requestId,
          ),
          requestId,
        );
      }
      let nextConnectionId = row.connection_id;
      if (body.connectionId !== undefined) {
        if (typeof body.connectionId !== "string" || !isUuidString(body.connectionId)) {
          return errorResponse(400, "VALIDATION_FAILED", requestId);
        }
        const matchingSocket = this.listSocketEntries().find(
          (entry) => entry.attachment.cid === body.connectionId,
        );
        if (!matchingSocket || matchingSocket.attachment.actorId !== actorId) {
          return errorResponse(409, "EDIT_SESSION_EXPIRED", requestId);
        }
        nextConnectionId = body.connectionId;
      }
      const nextExpiresAt = nowMs + row.ttl_ms;
      this.ctx.storage.sql.exec(
        "UPDATE edit_sessions SET expires_at = ?, connection_id = ? WHERE id = ? AND released_at IS NULL",
        nextExpiresAt,
        nextConnectionId,
        editSessionId,
      );
      return jsonResponse(
        200,
        successEnvelope(
          { editSessionId, objectId, expiresAt: new Date(nextExpiresAt).toISOString() },
          requestId,
        ),
        requestId,
      );
    }

    if (action === "release-all") {
      const reasonRaw = typeof body.reason === "string" ? body.reason.trim() : "released";
      const reason = reasonRaw.slice(0, 40) || "released";
      const activeRows = this.listActiveEditSessionRows(nowMs);
      for (const row of activeRows) {
        this.ctx.storage.sql.exec(
          "UPDATE edit_sessions SET released_at = ?, release_reason = ? WHERE id = ? AND released_at IS NULL",
          nowMs,
          reason,
          row.id,
        );
        const updated = this.getEditSessionRow(row.id);
        if (updated) this.emitEditSessionChanged("released", updated);
      }
      return jsonResponse(
        200,
        successEnvelope(
          { releasedCount: activeRows.length, editSessionIds: activeRows.map((row) => row.id) },
          requestId,
        ),
        requestId,
      );
    }

    return errorResponse(404, "NOT_FOUND", requestId);
  }

  async fetch(request: Request): Promise<Response> {
    const requestId = jsonRequestId();
    const url = new URL(request.url);
    const boardId = request.headers.get("x-room-board-id") ?? "";
    if (!isUuidString(boardId)) return errorResponse(400, "VALIDATION_FAILED", requestId);
    try {
      this.ensureBoardId(boardId);
    } catch {
      return errorResponse(500, "INTERNAL_ERROR", requestId);
    }

    if (url.pathname === "/cursor" && request.method === "GET") {
      const epoch = this.currentEpoch();
      const sequence = this.currentSequence();
      return jsonResponse(
        200,
        successEnvelope(
          { boardId, epoch, sequence, cursor: formatRoomCursor(epoch, sequence) },
          requestId,
        ),
        requestId,
      );
    }

    if (url.pathname === "/events" && request.method === "POST") {
      const rawBody = await request.text();
      if (encodeText(rawBody).byteLength > BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES) {
        return errorResponse(413, "INPUT_TOO_LARGE", requestId);
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return errorResponse(400, "VALIDATION_FAILED", requestId);
      }
      if (!isPlainRecord(parsed)) return errorResponse(400, "VALIDATION_FAILED", requestId);
      const { eventType, boardRevision, payload } = parsed;
      if (
        !isAllowedEventType(eventType) ||
        typeof boardRevision !== "number" ||
        !Number.isInteger(boardRevision) ||
        boardRevision < 0 ||
        !isPlainRecord(payload)
      ) {
        return errorResponse(400, "VALIDATION_FAILED", requestId);
      }
      const event = this.appendEvent({ eventType, boardRevision, payload });
      return jsonResponse(200, successEnvelope(event, requestId), requestId);
    }

    if (url.pathname === "/edit-sessions" || url.pathname.startsWith("/edit-sessions/")) {
      return this.handleEditSessions(request, requestId, url.pathname);
    }

    if (url.pathname === "/revoke" && request.method === "POST") {
      const parsedBody = await this.readInternalBody(request, requestId);
      if (!parsedBody.ok) return parsedBody.response;
      const { actorId, sessionId, all, reason } = parsedBody.body;
      if (
        (actorId !== undefined && (typeof actorId !== "string" || !isUuidString(actorId))) ||
        (sessionId !== undefined && (typeof sessionId !== "string" || !isUuidString(sessionId))) ||
        (all !== undefined && typeof all !== "boolean") ||
        (actorId === undefined && sessionId === undefined && all !== true)
      ) {
        return errorResponse(400, "VALIDATION_FAILED", requestId);
      }
      const reasonRaw = typeof reason === "string" ? reason.trim() : "revoked";
      const reasonText = reasonRaw.slice(0, 40) || "revoked";
      let closedCount = 0;
      let releasedSessionCount = 0;
      for (const entry of this.listSocketEntries()) {
        const matches =
          all === true ||
          entry.attachment.actorId === actorId ||
          entry.attachment.sessionId === sessionId;
        if (!matches) continue;
        releasedSessionCount += this.closeRevokedSocket(entry.socket, entry.attachment, reasonText);
        closedCount += 1;
      }
      return jsonResponse(
        200,
        successEnvelope({ closedCount, releasedSessionCount }, requestId),
        requestId,
      );
    }

    if (url.pathname === "/ws" && request.method === "GET") {
      const actorId = request.headers.get("x-room-actor-id") ?? "";
      const sessionId = request.headers.get("x-room-session-id") ?? "";
      const ticketId = request.headers.get("x-room-ticket-id") ?? "";
      const authExp = Number(request.headers.get("x-room-auth-exp") ?? "0");
      if (
        !isUuidString(actorId) ||
        !isUuidString(sessionId) ||
        !isUuidString(ticketId) ||
        !Number.isSafeInteger(authExp) ||
        authExp <= 0
      ) {
        return errorResponse(401, "UNAUTHENTICATED", requestId);
      }
      let displayName = actorId;
      try {
        const decoded = decodeURIComponent(request.headers.get("x-room-display-name") ?? "").trim();
        if (decoded) displayName = decoded.slice(0, 120);
      } catch {
        // Fall back to actor id when the display-name header is malformed.
      }
      let avatarUrl: string | null = null;
      try {
        const decodedAvatar = decodeURIComponent(
          request.headers.get("x-room-avatar-url") ?? "",
        ).trim();
        if (isAvatarUrl(decodedAvatar)) avatarUrl = decodedAvatar;
      } catch {
        // Ignore malformed avatar URL header.
      }
      const cursorParam = url.searchParams.get("cursor") ?? "";
      const replay = this.readReplay(cursorParam);
      if (!replay.ok) {
        const status = replay.code === "SNAPSHOT_EXPIRED" ? 409 : 400;
        return errorResponse(status, replay.code, requestId);
      }
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      const cid = crypto.randomUUID();
      const connectedAt = Date.now();
      const attachment: SocketAttachment = {
        actorId,
        sessionId,
        ticketId,
        cid,
        connectedAt,
        displayName,
        avatarUrl,
        authExp,
        selectionObjectId: null,
        cursor: null,
        presenceUpdatedAt: new Date(connectedAt).toISOString(),
        presenceWindowStart: connectedAt,
        presenceWindowCount: 0,
        commandTokens: BOARD_ROOM_COMMAND_RATE_LIMIT_BURST,
        commandTokensUpdatedAt: connectedAt,
      };
      server.serializeAttachment(attachment);
      server.send(
        JSON.stringify({
          type: "ready",
          boardId,
          actorId,
          cid,
          cursor: replay.cursor,
          epoch: replay.epoch,
          sequence: replay.sequence,
          replayed: replay.replayed,
        }),
      );
      const presences = this.listSocketEntries().map((entry) =>
        this.presenceFromAttachment(entry.attachment),
      );
      server.send(JSON.stringify({ type: "presence_snapshot", presences }));
      this.broadcastToAllExcept(
        { type: "presence", presence: this.presenceFromAttachment(attachment) },
        cid,
      );
      this.ensureAuthAlarm();
      const init: ResponseInit & { webSocket: RoomSocket } = {
        status: 101,
        webSocket: client,
        headers: {
          "Sec-WebSocket-Protocol": BOARD_ROOM_PROTOCOL,
          "Cache-Control": "no-store",
        },
      };
      return new Response(null, init);
    }

    return errorResponse(404, "NOT_FOUND", requestId);
  }

  async webSocketMessage(socket: RoomSocket, message: string | ArrayBuffer): Promise<void> {
    const attachment = this.readSocketAttachment(socket);
    if (!attachment) {
      this.sendSocketError(socket, "UNAUTHENTICATED");
      return;
    }
    const nowMs = Date.now();
    const rate = consumeCommandRateToken(resolveCommandRateBucket(attachment, nowMs), nowMs);
    if (!rate.allowed) {
      this.sendSocketError(socket, "RATE_LIMITED");
      return;
    }
    const countedAttachment: SocketAttachment = {
      ...attachment,
      commandTokens: rate.bucket.tokens,
      commandTokensUpdatedAt: rate.bucket.updatedAt,
    };
    this.writeSocketAttachment(socket, countedAttachment);

    const text = typeof message === "string" ? message : decodeText(new Uint8Array(message));
    if (encodeText(text).byteLength > MAX_WS_MESSAGE_BYTES) {
      this.sendSocketError(socket, "INPUT_TOO_LARGE");
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      this.sendSocketError(socket, "MALFORMED_REQUEST");
      return;
    }
    if (!isPlainRecord(parsed)) {
      this.sendSocketError(socket, "MALFORMED_REQUEST");
      return;
    }
    if (parsed.type === "ping") {
      try {
        socket.send(JSON.stringify({ type: "pong" }));
      } catch {
        // Ignore send failures on closing sockets.
      }
      return;
    }
    if (parsed.type === "presence") {
      const selection = parsed.selectionObjectId;
      const cursorValue = parsed.cursor;
      const validSelection =
        selection === undefined ||
        selection === null ||
        (typeof selection === "string" && isUuidString(selection));
      const validCursor =
        cursorValue === undefined || cursorValue === null || isPresenceCursor(cursorValue);
      if (
        !validSelection ||
        !validCursor ||
        (selection === undefined && cursorValue === undefined)
      ) {
        this.sendSocketError(socket, "VALIDATION_FAILED");
        return;
      }
      this.handlePresenceMessage(
        socket,
        countedAttachment,
        selection as string | null | undefined,
        cursorValue as PresenceCursor | null | undefined,
      );
      return;
    }
    if (parsed.type === "auth") {
      const ticket = parsed.ticket;
      if (typeof ticket !== "string" || !ticket || !this.env.ROOM_TICKET_SECRET) {
        this.sendSocketError(socket, "VALIDATION_FAILED");
        return;
      }
      const verified = await verifyRoomTicketToken({
        token: ticket,
        secret: this.env.ROOM_TICKET_SECRET,
        nowSeconds: Math.floor(Date.now() / 1000),
        expectedBoardId: this.currentBoardId(),
      });
      if (
        !verified.ok ||
        verified.payload.userId !== countedAttachment.actorId ||
        verified.payload.sessionId !== countedAttachment.sessionId
      ) {
        this.closeRevokedSocket(socket, countedAttachment, "auth_rejected");
        return;
      }
      const next: SocketAttachment = {
        ...countedAttachment,
        authExp: verified.payload.exp,
        displayName:
          verified.payload.displayName.trim().slice(0, 120) || countedAttachment.displayName,
        avatarUrl: verified.payload.avatarUrl,
      };
      this.writeSocketAttachment(socket, next);
      this.ensureAuthAlarm();
      return;
    }
    this.sendSocketError(socket, "UNKNOWN_MESSAGE_TYPE");
  }

  private handlePresenceMessage(
    socket: RoomSocket,
    attachment: SocketAttachment,
    selectionObjectId: string | null | undefined,
    cursor: PresenceCursor | null | undefined,
  ): void {
    const nowMs = Date.now();
    let windowStart = attachment.presenceWindowStart;
    let windowCount = attachment.presenceWindowCount;
    if (nowMs - windowStart >= BOARD_ROOM_PRESENCE_RATE_WINDOW_MS) {
      windowStart = nowMs;
      windowCount = 0;
    }
    if (windowCount >= BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND) {
      this.sendSocketError(socket, "RATE_LIMITED");
      return;
    }
    windowCount += 1;
    const next: SocketAttachment = {
      ...attachment,
      selectionObjectId:
        selectionObjectId === undefined ? attachment.selectionObjectId : selectionObjectId,
      cursor: cursor === undefined ? (attachment.cursor ?? null) : cursor,
      presenceUpdatedAt: new Date(nowMs).toISOString(),
      presenceWindowStart: windowStart,
      presenceWindowCount: windowCount,
    };
    this.writeSocketAttachment(socket, next);
    this.broadcast({ type: "presence", presence: this.presenceFromAttachment(next) });
  }

  private sendSocketError(socket: RoomSocket, code: string): void {
    const messages: Record<string, string> = {
      INPUT_TOO_LARGE: ERROR_MESSAGES.INPUT_TOO_LARGE,
      MALFORMED_REQUEST: "รูปแบบข้อความไม่ถูกต้อง",
      VALIDATION_FAILED: ERROR_MESSAGES.VALIDATION_FAILED,
      RATE_LIMITED: ERROR_MESSAGES.RATE_LIMITED,
      UNAUTHENTICATED: ERROR_MESSAGES.UNAUTHENTICATED,
      UNKNOWN_MESSAGE_TYPE: "ไม่รู้จักชนิดข้อความนี้",
    };
    const message = messages[code] ?? messages.UNKNOWN_MESSAGE_TYPE ?? "";
    try {
      socket.send(JSON.stringify({ type: "error", code, message }));
    } catch {
      // Ignore send failures on closing sockets.
    }
  }

  async webSocketClose(socket: RoomSocket, code: number, reason: string): Promise<void> {
    this.handleSocketDisconnect(socket, "disconnected");
    try {
      socket.close(code, reason);
    } catch {
      // Socket already closed.
    }
  }

  async webSocketError(socket: RoomSocket): Promise<void> {
    this.handleSocketDisconnect(socket, "connection_error");
    try {
      socket.close(1011, "error");
    } catch {
      // Socket already closed.
    }
  }
}

function extractTicketFromProtocols(header: string | null): string | null {
  if (!header) return null;
  const protocols = header
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (!protocols.includes(BOARD_ROOM_PROTOCOL)) return null;
  return protocols.find((value) => value.startsWith(`${BOARD_ROOM_TICKET_PREFIX}.`)) ?? null;
}

const boardRoomWorker = {
  async fetch(request: Request, env: BoardRoomWorkerEnv): Promise<Response> {
    const requestId = jsonRequestId();
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return jsonResponse(
        200,
        successEnvelope(
          { service: "our-roots-board-room", protocol: BOARD_ROOM_PROTOCOL, version: 1 },
          requestId,
        ),
        requestId,
      );
    }

    const internalMatch =
      /^\/internal\/boards\/([^/]+)\/(cursor|events|revoke|edit-sessions(?:\/[a-z-]+)?)$/.exec(
        url.pathname,
      );
    if (internalMatch) {
      const boardId = internalMatch[1] ?? "";
      const action = internalMatch[2] ?? "";
      if (!isUuidString(boardId)) return errorResponse(400, "VALIDATION_FAILED", requestId);
      if (!env.ROOM_INTERNAL_SECRET) {
        return errorResponse(503, "SERVICE_UNAVAILABLE", requestId);
      }
      const auth = request.headers.get("authorization") ?? "";
      const authorized = await secretsEqual(auth, `Bearer ${env.ROOM_INTERNAL_SECRET}`);
      if (!authorized) return errorResponse(401, "UNAUTHENTICATED", requestId);
      if (action === "cursor" && request.method !== "GET") {
        return errorResponse(405, "VALIDATION_FAILED", requestId);
      }
      if (action === "events" && request.method !== "POST") {
        return errorResponse(405, "VALIDATION_FAILED", requestId);
      }
      if (action === "revoke" && request.method !== "POST") {
        return errorResponse(405, "VALIDATION_FAILED", requestId);
      }
      if (action === "edit-sessions" && request.method !== "GET") {
        return errorResponse(405, "VALIDATION_FAILED", requestId);
      }
      if (action.startsWith("edit-sessions/") && request.method !== "POST") {
        return errorResponse(405, "VALIDATION_FAILED", requestId);
      }
      const stub = env.BOARD_ROOM.get(env.BOARD_ROOM.idFromName(boardId));
      if (action === "cursor") {
        return stub.fetch(
          new Request("https://board-room.internal/cursor", {
            method: "GET",
            headers: { "x-room-board-id": boardId },
          }),
        );
      }
      if (action === "edit-sessions") {
        return stub.fetch(
          new Request("https://board-room.internal/edit-sessions", {
            method: "GET",
            headers: { "x-room-board-id": boardId },
          }),
        );
      }
      const body = await request.text();
      const doPath = action === "events" ? "/events" : `/${action}`;
      return stub.fetch(
        new Request(`https://board-room.internal${doPath}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-room-board-id": boardId,
          },
          body,
        }),
      );
    }

    if (url.pathname === "/ws") {
      if (request.method !== "GET") return errorResponse(405, "VALIDATION_FAILED", requestId);
      const upgrade = request.headers.get("upgrade")?.toLowerCase() ?? "";
      if (upgrade !== "websocket") return errorResponse(400, "VALIDATION_FAILED", requestId);
      const boardId = url.searchParams.get("boardId") ?? "";
      const familyId = url.searchParams.get("familyId") ?? "";
      if (!isUuidString(boardId) || !isUuidString(familyId)) {
        return errorResponse(400, "VALIDATION_FAILED", requestId);
      }
      if (!env.ROOM_TICKET_SECRET) {
        return errorResponse(503, "SERVICE_UNAVAILABLE", requestId);
      }
      const ticket = extractTicketFromProtocols(request.headers.get("sec-websocket-protocol"));
      if (!ticket) return errorResponse(401, "UNAUTHENTICATED", requestId);
      const verified = await verifyRoomTicketToken({
        token: ticket,
        secret: env.ROOM_TICKET_SECRET,
        nowSeconds: Math.floor(Date.now() / 1000),
        expectedBoardId: boardId,
      });
      if (!verified.ok || verified.payload.familyId !== familyId) {
        return errorResponse(401, "UNAUTHENTICATED", requestId);
      }
      const headers = new Headers(request.headers);
      headers.set("x-room-board-id", boardId);
      headers.set("x-room-actor-id", verified.payload.userId);
      headers.set("x-room-session-id", verified.payload.sessionId);
      headers.set("x-room-ticket-id", verified.payload.jti);
      headers.set("x-room-auth-exp", String(verified.payload.exp));
      headers.set("x-room-display-name", encodeURIComponent(verified.payload.displayName));
      headers.set("x-room-avatar-url", encodeURIComponent(verified.payload.avatarUrl ?? ""));
      const stub = env.BOARD_ROOM.get(env.BOARD_ROOM.idFromName(boardId));
      return stub.fetch(new Request(request, { headers }));
    }

    return errorResponse(404, "NOT_FOUND", requestId);
  },

  async scheduled(
    _controller: unknown,
    env: BoardRoomWorkerEnv,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ): Promise<void> {
    ctx.waitUntil(
      Promise.all([
        runScheduledOutboxFlush(env).then((result) => {
          if (result.attempted) console.info("[board-room] scheduled outbox flush", result);
        }),
        runScheduledExportCleanup(env).then((result) => {
          if (result.attempted) console.info("[board-room] scheduled export cleanup", result);
        }),
      ]),
    );
  },
};

export default boardRoomWorker;
