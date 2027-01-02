import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BOARD_EDIT_SESSION_RENEW_INTERVAL_MS as APP_EDIT_SESSION_RENEW_INTERVAL_MS,
  BOARD_EDIT_SESSION_TTL_MS as APP_EDIT_SESSION_TTL_MS,
  BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS as APP_AUTH_RECHECK_INTERVAL_MS,
  BOARD_ROOM_COMMAND_RATE_LIMIT_BURST as APP_COMMAND_RATE_LIMIT_BURST,
  BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND as APP_COMMAND_RATE_LIMIT_PER_SECOND,
  BOARD_ROOM_EVENT_BUFFER_LIMIT as APP_EVENT_BUFFER_LIMIT,
  BOARD_ROOM_EVENT_BUFFER_TTL_MS as APP_EVENT_BUFFER_TTL_MS,
  BOARD_ROOM_EVENT_TYPES as APP_EVENT_TYPES,
  BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES as APP_MAX_EVENT_PAYLOAD_BYTES,
  BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND as APP_PRESENCE_RATE_LIMIT,
  BOARD_ROOM_PRESENCE_RATE_WINDOW_MS as APP_PRESENCE_RATE_WINDOW_MS,
  BOARD_ROOM_PROTOCOL as APP_PROTOCOL,
  BOARD_ROOM_TICKET_PREFIX as APP_TICKET_PREFIX,
} from "../../../src/domain/constants/board-realtime";
import { signBoardRoomTicket } from "../../../src/server/realtime/sign-board-room-ticket";
import boardRoomWorker, {
  BOARD_EDIT_SESSION_RENEW_INTERVAL_MS,
  BOARD_EDIT_SESSION_TTL_MS,
  BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS,
  BOARD_ROOM_COMMAND_RATE_LIMIT_BURST,
  BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND,
  BOARD_ROOM_EVENT_BUFFER_LIMIT,
  BOARD_ROOM_EVENT_BUFFER_TTL_MS,
  BOARD_ROOM_EVENT_TYPES,
  BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES,
  BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND,
  BOARD_ROOM_PRESENCE_RATE_WINDOW_MS,
  BOARD_ROOM_PROTOCOL,
  BOARD_ROOM_TICKET_PREFIX,
  BoardRoom,
  consumeCommandRateToken,
  formatRoomCursor,
  isUuidString,
  parseRoomCursor,
  resolveCommandRateBucket,
  runScheduledExportCleanup,
  runScheduledOutboxFlush,
  verifyRoomTicketToken,
} from "./board-room-worker";

const SECRET = "ticket-secret-".padEnd(32, "x");

function baseTicketParams(overrides: Record<string, unknown> = {}) {
  return {
    secret: SECRET,
    boardId: randomUUID(),
    familyId: randomUUID(),
    userId: randomUUID(),
    sessionId: randomUUID(),
    displayName: "owner",
    nowSeconds: 1_800_000_000,
    ttlSeconds: 60,
    ...overrides,
  };
}

describe("board room worker protocol constants", () => {
  it("stay aligned with the app domain constants", () => {
    expect(BOARD_ROOM_PROTOCOL).toBe(APP_PROTOCOL);
    expect(BOARD_ROOM_TICKET_PREFIX).toBe(APP_TICKET_PREFIX);
    expect(BOARD_EDIT_SESSION_TTL_MS).toBe(APP_EDIT_SESSION_TTL_MS);
    expect(BOARD_EDIT_SESSION_RENEW_INTERVAL_MS).toBe(APP_EDIT_SESSION_RENEW_INTERVAL_MS);
    expect(BOARD_ROOM_EVENT_BUFFER_LIMIT).toBe(APP_EVENT_BUFFER_LIMIT);
    expect(BOARD_ROOM_EVENT_BUFFER_TTL_MS).toBe(APP_EVENT_BUFFER_TTL_MS);
    expect(BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES).toBe(APP_MAX_EVENT_PAYLOAD_BYTES);
    expect(BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND).toBe(APP_PRESENCE_RATE_LIMIT);
    expect(BOARD_ROOM_PRESENCE_RATE_WINDOW_MS).toBe(APP_PRESENCE_RATE_WINDOW_MS);
    expect(BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND).toBe(APP_COMMAND_RATE_LIMIT_PER_SECOND);
    expect(BOARD_ROOM_COMMAND_RATE_LIMIT_BURST).toBe(APP_COMMAND_RATE_LIMIT_BURST);
    expect(BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS).toBe(APP_AUTH_RECHECK_INTERVAL_MS);
    expect(BOARD_ROOM_EVENT_TYPES).toEqual(APP_EVENT_TYPES);
  });
});

describe("board room command rate limit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  class FakeRoomSocket {
    attachment: unknown = null;
    sent: string[] = [];

    serializeAttachment(value: unknown): void {
      this.attachment = value;
    }

    deserializeAttachment(): unknown {
      return this.attachment;
    }

    send(value: string): void {
      this.sent.push(value);
    }

    close(): void {
      // No-op for rate-limit tests.
    }
  }

  function baseAttachment(nowMs: number) {
    return {
      actorId: randomUUID(),
      sessionId: randomUUID(),
      ticketId: randomUUID(),
      cid: randomUUID(),
      connectedAt: nowMs,
      displayName: "owner",
      avatarUrl: null,
      authExp: Math.floor(nowMs / 1000) + 3600,
      selectionObjectId: null,
      cursor: null,
      presenceUpdatedAt: new Date(nowMs).toISOString(),
      presenceWindowStart: nowMs,
      presenceWindowCount: 0,
      commandTokens: BOARD_ROOM_COMMAND_RATE_LIMIT_BURST,
      commandTokensUpdatedAt: nowMs,
    };
  }

  function fakeRoom(sockets: FakeRoomSocket[]): BoardRoom {
    const ctx = {
      storage: { sql: { exec: () => [] } },
      blockConcurrencyWhile: async (callback: () => Promise<unknown> | unknown) => {
        await callback();
      },
      acceptWebSocket: () => undefined,
      getWebSockets: () => sockets,
    };
    const env = {
      BOARD_ROOM: { idFromName: () => null, get: () => ({ fetch: async () => new Response() }) },
      ROOM_TICKET_SECRET: SECRET,
      ROOM_INTERNAL_SECRET: "internal-secret-".padEnd(32, "z"),
    };
    return new BoardRoom(
      ctx as unknown as ConstructorParameters<typeof BoardRoom>[0],
      env as unknown as ConstructorParameters<typeof BoardRoom>[1],
    );
  }

  it("refills 30 tokens per second up to a burst of 60 and falls back for legacy attachments", () => {
    expect(BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND).toBe(30);
    expect(BOARD_ROOM_COMMAND_RATE_LIMIT_BURST).toBe(60);
    expect(resolveCommandRateBucket({}, 1000)).toEqual({ tokens: 60, updatedAt: 1000 });
    expect(
      resolveCommandRateBucket({ commandTokens: 5, commandTokensUpdatedAt: 900 }, 1000),
    ).toEqual({
      tokens: 5,
      updatedAt: 900,
    });
    expect(consumeCommandRateToken({ tokens: 60, updatedAt: 1000 }, 1000)).toEqual({
      allowed: true,
      bucket: { tokens: 59, updatedAt: 1000 },
    });
    expect(consumeCommandRateToken({ tokens: 0, updatedAt: 1000 }, 1033)).toEqual({
      allowed: false,
      bucket: { tokens: 0, updatedAt: 1000 },
    });
    const fractional = consumeCommandRateToken({ tokens: 0, updatedAt: 1000 }, 1034);
    expect(fractional.allowed).toBe(true);
    expect(fractional.bucket.updatedAt).toBe(1034);
    expect(fractional.bucket.tokens).toBeCloseTo(0.02, 6);
    expect(consumeCommandRateToken({ tokens: 50, updatedAt: 0 }, 100000)).toEqual({
      allowed: true,
      bucket: { tokens: 59, updatedAt: 100000 },
    });
  });

  it("allows a burst of 60 messages per connection, rejects the 61st, then refills 30 per second", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-02T00:00:00.000Z"));
    const nowMs = Date.now();
    const socket = new FakeRoomSocket();
    socket.attachment = baseAttachment(nowMs);
    const room = fakeRoom([socket]);
    const roomSocket = socket as unknown as Parameters<BoardRoom["webSocketMessage"]>[0];
    const ping = JSON.stringify({ type: "ping" });

    for (let index = 0; index < 60; index += 1) {
      await room.webSocketMessage(roomSocket, ping);
    }
    expect(socket.sent.filter((line) => line.includes('"pong"'))).toHaveLength(60);
    expect(socket.sent.some((line) => line.includes("RATE_LIMITED"))).toBe(false);
    expect((socket.attachment as { commandTokens?: number }).commandTokens).toBe(0);

    await room.webSocketMessage(roomSocket, ping);
    expect(socket.sent.filter((line) => line.includes('"pong"'))).toHaveLength(60);
    expect(JSON.parse(socket.sent.at(-1) ?? "{}")).toMatchObject({
      type: "error",
      code: "RATE_LIMITED",
    });

    vi.setSystemTime(new Date(nowMs + 1000));
    for (let index = 0; index < 30; index += 1) {
      await room.webSocketMessage(roomSocket, ping);
    }
    expect(socket.sent.filter((line) => line.includes('"pong"'))).toHaveLength(90);
    await room.webSocketMessage(roomSocket, ping);
    expect(socket.sent.filter((line) => line.includes('"pong"'))).toHaveLength(90);
    expect(JSON.parse(socket.sent.at(-1) ?? "{}")).toMatchObject({
      type: "error",
      code: "RATE_LIMITED",
    });
  });
});

describe("board room cursor", () => {
  it("round-trips epoch and sequence", () => {
    const epoch = randomUUID();
    const cursor = formatRoomCursor(epoch, 42);
    expect(parseRoomCursor(cursor)).toEqual({ epoch, sequence: 42 });
    expect(parseRoomCursor(formatRoomCursor(epoch, 0))).toEqual({ epoch, sequence: 0 });
  });

  it("rejects malformed or unsafe cursors", () => {
    expect(parseRoomCursor("")).toBeNull();
    expect(parseRoomCursor(`${randomUUID()}:`)).toBeNull();
    expect(parseRoomCursor(`${randomUUID()}:-1`)).toBeNull();
    expect(parseRoomCursor(`${randomUUID()}:1.5`)).toBeNull();
    expect(parseRoomCursor(`not-a-uuid:1`)).toBeNull();
    expect(parseRoomCursor("epoch:1:2")).toBeNull();
  });
});

describe("board room ticket verification", () => {
  it("accepts a valid Node-signed ticket for the bound board and time", async () => {
    const params = baseTicketParams();
    const signed = signBoardRoomTicket(params);
    expect(signed.ticket.split(".")).toHaveLength(3);
    expect(signed.ticket.startsWith(`${BOARD_ROOM_TICKET_PREFIX}.`)).toBe(true);

    const verified = await verifyRoomTicketToken({
      token: signed.ticket,
      secret: SECRET,
      nowSeconds: params.nowSeconds,
      expectedBoardId: params.boardId,
    });
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.payload.boardId).toBe(params.boardId);
      expect(verified.payload.familyId).toBe(params.familyId);
      expect(verified.payload.userId).toBe(params.userId);
      expect(verified.payload.sessionId).toBe(params.sessionId);
      expect(verified.payload.displayName).toBe("owner");
      expect(verified.payload.avatarUrl).toBeNull();
      expect(verified.payload.exp).toBe(params.nowSeconds + 60);
    }
  });

  it("rejects expired tickets at and after expiry", async () => {
    const params = baseTicketParams();
    const signed = signBoardRoomTicket(params);
    const atExpiry = await verifyRoomTicketToken({
      token: signed.ticket,
      secret: SECRET,
      nowSeconds: params.nowSeconds + 60,
      expectedBoardId: params.boardId,
    });
    expect(atExpiry).toEqual({ ok: false, code: "UNAUTHENTICATED" });
  });

  it("rejects wrong board, wrong secret, tampering, and malformed tokens", async () => {
    const params = baseTicketParams();
    const signed = signBoardRoomTicket(params);
    const wrongBoard = await verifyRoomTicketToken({
      token: signed.ticket,
      secret: SECRET,
      nowSeconds: params.nowSeconds,
      expectedBoardId: randomUUID(),
    });
    expect(wrongBoard.ok).toBe(false);

    const wrongSecret = await verifyRoomTicketToken({
      token: signed.ticket,
      secret: "another-secret-".padEnd(32, "y"),
      nowSeconds: params.nowSeconds,
      expectedBoardId: params.boardId,
    });
    expect(wrongSecret.ok).toBe(false);

    const parts = signed.ticket.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ ...signed.payload, exp: params.nowSeconds + 9999 }),
      "utf8",
    ).toString("base64url");
    const tampered = await verifyRoomTicketToken({
      token: `${parts[0]}.${tamperedPayload}.${parts[2]}`,
      secret: SECRET,
      nowSeconds: params.nowSeconds,
      expectedBoardId: params.boardId,
    });
    expect(tampered.ok).toBe(false);

    for (const token of ["", "v1.only", "v2.a.b", "v1.!!!.sig", `${signed.ticket}.extra`]) {
      const result = await verifyRoomTicketToken({
        token,
        secret: SECRET,
        nowSeconds: params.nowSeconds,
        expectedBoardId: params.boardId,
      });
      expect(result.ok).toBe(false);
    }
  });

  it("validates UUID helpers used for room bindings", () => {
    expect(isUuidString(randomUUID())).toBe(true);
    expect(isUuidString("board-1")).toBe(false);
    expect(isUuidString("")).toBe(false);
  });

  it("runs the scheduled outbox flush only when ROOM_APP_URL is configured", async () => {
    const env = {
      BOARD_ROOM: { idFromName: () => null, get: () => ({ fetch: async () => new Response() }) },
      ROOM_TICKET_SECRET: SECRET,
      ROOM_INTERNAL_SECRET: "internal-secret-".padEnd(32, "z"),
      ROOM_APP_URL: "https://app.example/",
    };
    const captured: { url: string; init: RequestInit | undefined } = {
      url: "",
      init: undefined,
    };
    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      captured.url = String(input);
      captured.init = init;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    const result = await runScheduledOutboxFlush(env, fakeFetch);
    expect(result).toEqual({ attempted: true, ok: true, status: 200 });
    expect(captured.url).toBe("https://app.example/api/internal/realtime/outbox/flush");
    expect(captured.init?.method).toBe("POST");
    expect((captured.init?.headers as Record<string, string>).authorization).toBe(
      `Bearer ${env.ROOM_INTERNAL_SECRET}`,
    );

    const skipped = await runScheduledOutboxFlush({ ...env, ROOM_APP_URL: undefined }, fakeFetch);
    expect(skipped).toEqual({ attempted: false, ok: false, status: 0 });

    const failedFetch = (async () => {
      throw new Error("network");
    }) as typeof fetch;
    const failed = await runScheduledOutboxFlush(env, failedFetch);
    expect(failed).toEqual({ attempted: true, ok: false, status: 0 });
  });

  it("runs the scheduled export cleanup only when ROOM_APP_URL and EXPORT_CLEANUP_SECRET are configured", async () => {
    const cleanupSecret = "cleanup-secret-".padEnd(32, "c");
    const env = {
      BOARD_ROOM: { idFromName: () => null, get: () => ({ fetch: async () => new Response() }) },
      ROOM_TICKET_SECRET: SECRET,
      ROOM_INTERNAL_SECRET: "internal-secret-".padEnd(32, "z"),
      ROOM_APP_URL: "https://app.example/",
      EXPORT_CLEANUP_SECRET: cleanupSecret,
    };
    const captured: { url: string; init: RequestInit | undefined } = {
      url: "",
      init: undefined,
    };
    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      captured.url = String(input);
      captured.init = init;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    const result = await runScheduledExportCleanup(env, fakeFetch);
    expect(result).toEqual({ attempted: true, ok: true, status: 200 });
    expect(captured.url).toBe("https://app.example/api/internal/exports/cleanup");
    expect(captured.init?.method).toBe("POST");
    expect((captured.init?.headers as Record<string, string>).authorization).toBe(
      `Bearer ${cleanupSecret}`,
    );

    const skippedNoSecret = await runScheduledExportCleanup(
      { ...env, EXPORT_CLEANUP_SECRET: undefined },
      fakeFetch,
    );
    expect(skippedNoSecret).toEqual({ attempted: false, ok: false, status: 0 });
    const skippedNoUrl = await runScheduledExportCleanup(
      { ...env, ROOM_APP_URL: undefined },
      fakeFetch,
    );
    expect(skippedNoUrl).toEqual({ attempted: false, ok: false, status: 0 });

    const failedFetch = (async () => {
      throw new Error("network");
    }) as typeof fetch;
    const failed = await runScheduledExportCleanup(env, failedFetch);
    expect(failed).toEqual({ attempted: true, ok: false, status: 0 });
  });

  it("scheduled handler triggers outbox flush and export cleanup with their own secrets", async () => {
    const cleanupSecret = "cleanup-secret-".padEnd(32, "c");
    const env = {
      BOARD_ROOM: { idFromName: () => null, get: () => ({ fetch: async () => new Response() }) },
      ROOM_TICKET_SECRET: SECRET,
      ROOM_INTERNAL_SECRET: "internal-secret-".padEnd(32, "z"),
      ROOM_APP_URL: "https://app.example/",
      EXPORT_CLEANUP_SECRET: cleanupSecret,
    };
    const calls: Array<{ url: string; auth: string }> = [];
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ url: String(input), auth: headers.authorization ?? "" });
      return new Response("{}", { status: 200 });
    });
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    try {
      const pending: Promise<unknown>[] = [];
      await boardRoomWorker.scheduled({}, env, {
        waitUntil(promise) {
          pending.push(promise);
        },
      });
      await Promise.all(pending);
      expect(calls.sort((a, b) => a.url.localeCompare(b.url))).toEqual([
        {
          url: "https://app.example/api/internal/exports/cleanup",
          auth: `Bearer ${cleanupSecret}`,
        },
        {
          url: "https://app.example/api/internal/realtime/outbox/flush",
          auth: `Bearer ${env.ROOM_INTERNAL_SECRET}`,
        },
      ]);
      expect(infoSpy).toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
      infoSpy.mockRestore();
    }
  });
});
