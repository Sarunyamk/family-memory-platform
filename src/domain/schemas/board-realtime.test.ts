import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  boardRealtimeTokenViewSchema,
  boardRoomCursorDataSchema,
  boardRoomEventEnvelopeSchema,
  boardRoomReadyMessageSchema,
  boardRoomServerMessageSchema,
  boardRoomTicketPayloadSchema,
} from "./board-realtime";

const baseTicket = {
  v: 1,
  jti: randomUUID(),
  boardId: randomUUID(),
  familyId: randomUUID(),
  userId: randomUUID(),
  sessionId: randomUUID(),
  iat: 1_800_000_000,
  exp: 1_800_000_060,
};

const baseEvent = {
  boardId: baseTicket.boardId,
  sequence: 1,
  boardRevision: 2,
  eventType: "object_created",
  emittedAt: "2026-12-30T00:00:00.000Z",
  payload: { objectId: randomUUID() },
};

describe("board realtime schemas", () => {
  it("validates strict ticket payloads and rejects unknown fields", () => {
    expect(boardRoomTicketPayloadSchema.parse(baseTicket)).toEqual(baseTicket);
    expect(() => boardRoomTicketPayloadSchema.parse({ ...baseTicket, extra: true })).toThrow();
    expect(() => boardRoomTicketPayloadSchema.parse({ ...baseTicket, v: 2 })).toThrow();
    expect(() =>
      boardRoomTicketPayloadSchema.parse({ ...baseTicket, boardId: "not-a-uuid" }),
    ).toThrow();
  });

  it("validates event envelopes, ready handshake, and token view", () => {
    const event = boardRoomEventEnvelopeSchema.parse(baseEvent);
    const ready = boardRoomReadyMessageSchema.parse({
      type: "ready",
      boardId: baseTicket.boardId,
      actorId: baseTicket.userId,
      cid: randomUUID(),
      cursor: `${randomUUID()}:1`,
      epoch: randomUUID(),
      sequence: 1,
      replayed: [event],
    });
    expect(ready.replayed).toHaveLength(1);
    expect(boardRoomServerMessageSchema.parse({ type: "pong" })).toEqual({ type: "pong" });
    expect(
      boardRoomServerMessageSchema.parse({
        type: "error",
        code: "UNKNOWN_MESSAGE_TYPE",
        message: "unsupported",
      }).type,
    ).toBe("error");
    expect(
      boardRoomCursorDataSchema.parse({
        boardId: baseTicket.boardId,
        epoch: randomUUID(),
        sequence: 3,
        cursor: "epoch:3",
      }).sequence,
    ).toBe(3);
    expect(
      boardRealtimeTokenViewSchema.parse({
        ticket: "v1.payload.signature",
        expiresAt: "2026-12-30T00:01:00.000Z",
        protocol: "our-roots.board-room.v1",
        wsUrl: "wss://realtime.example.workers.dev/ws",
      }).protocol,
    ).toBe("our-roots.board-room.v1");
  });

  it("rejects unsupported event types and negative sequences", () => {
    expect(() =>
      boardRoomEventEnvelopeSchema.parse({ ...baseEvent, eventType: "draft_saved" }),
    ).toThrow();
    expect(() => boardRoomEventEnvelopeSchema.parse({ ...baseEvent, sequence: 0 })).toThrow();
  });
});
