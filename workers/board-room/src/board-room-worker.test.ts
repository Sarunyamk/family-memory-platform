import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  BOARD_EDIT_SESSION_RENEW_INTERVAL_MS as APP_EDIT_SESSION_RENEW_INTERVAL_MS,
  BOARD_EDIT_SESSION_TTL_MS as APP_EDIT_SESSION_TTL_MS,
  BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS as APP_AUTH_RECHECK_INTERVAL_MS,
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
import {
  BOARD_EDIT_SESSION_RENEW_INTERVAL_MS,
  BOARD_EDIT_SESSION_TTL_MS,
  BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS,
  BOARD_ROOM_EVENT_BUFFER_LIMIT,
  BOARD_ROOM_EVENT_BUFFER_TTL_MS,
  BOARD_ROOM_EVENT_TYPES,
  BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES,
  BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND,
  BOARD_ROOM_PRESENCE_RATE_WINDOW_MS,
  BOARD_ROOM_PROTOCOL,
  BOARD_ROOM_TICKET_PREFIX,
  formatRoomCursor,
  isUuidString,
  parseRoomCursor,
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
    expect(BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS).toBe(APP_AUTH_RECHECK_INTERVAL_MS);
    expect(BOARD_ROOM_EVENT_TYPES).toEqual(APP_EVENT_TYPES);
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
});
