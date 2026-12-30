import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  boardRealtimeTokenViewSchema,
  boardRoomClientMessageSchema,
  boardRoomCursorDataSchema,
  boardRoomEventEnvelopeSchema,
  boardRoomPresenceViewSchema,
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
  displayName: "owner",
  avatarUrl: null,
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
    expect(() => boardRoomTicketPayloadSchema.parse({ ...baseTicket, displayName: " " })).toThrow();
    expect(() =>
      boardRoomTicketPayloadSchema.parse({ ...baseTicket, boardId: "not-a-uuid" }),
    ).toThrow();
  });

  it("validates presence and client message payloads", () => {
    const presence = {
      actorUserId: baseTicket.userId,
      actorDisplayName: "owner",
      actorAvatarUrl: null,
      cid: randomUUID(),
      selectionObjectId: null,
      cursor: null,
      updatedAt: "2026-12-30T00:00:00.000Z",
    };
    expect(boardRoomPresenceViewSchema.parse(presence)).toEqual(presence);
    expect(
      boardRoomPresenceViewSchema.parse({
        ...presence,
        actorAvatarUrl: "https://example.invalid/avatar.png",
      }).actorAvatarUrl,
    ).toBe("https://example.invalid/avatar.png");
    expect(
      boardRoomPresenceViewSchema.parse({
        ...presence,
        actorAvatarUrl: "data:image/png;base64,iVBORw0KGgo=",
      }).actorAvatarUrl,
    ).toBe("data:image/png;base64,iVBORw0KGgo=");
    expect(() =>
      boardRoomPresenceViewSchema.parse({ ...presence, actorAvatarUrl: "javascript:alert(1)" }),
    ).toThrow();
    expect(
      boardRoomPresenceViewSchema.parse({ ...presence, cursor: { x: 0.25, y: 1 } }).cursor,
    ).toEqual({ x: 0.25, y: 1 });
    expect(() =>
      boardRoomPresenceViewSchema.parse({ ...presence, cursor: { x: 1.2, y: 0 } }),
    ).toThrow();
    expect(
      boardRoomServerMessageSchema.parse({
        type: "presence_snapshot",
        presences: [presence],
      }).type,
    ).toBe("presence_snapshot");
    expect(
      boardRoomServerMessageSchema.parse({
        type: "presence",
        presence: { ...presence, selectionObjectId: randomUUID() },
      }).type,
    ).toBe("presence");
    expect(
      boardRoomServerMessageSchema.parse({ type: "presence_left", cid: presence.cid }).type,
    ).toBe("presence_left");
    expect(
      boardRoomClientMessageSchema.parse({ type: "presence", selectionObjectId: null }).type,
    ).toBe("presence");
    expect(
      boardRoomClientMessageSchema.parse({ type: "presence", cursor: { x: 0.5, y: 0.5 } }).type,
    ).toBe("presence");
    expect(
      boardRoomClientMessageSchema.parse({
        type: "presence",
        selectionObjectId: null,
        cursor: null,
      }).type,
    ).toBe("presence");
    expect(
      boardRoomClientMessageSchema.parse({ type: "auth", ticket: "v1.payload.sig" }).type,
    ).toBe("auth");
    expect(() =>
      boardRoomClientMessageSchema.parse({ type: "presence", selectionObjectId: "nope" }),
    ).toThrow();
    expect(() =>
      boardRoomClientMessageSchema.parse({ type: "presence", cursor: { x: -0.1, y: 0 } }),
    ).toThrow();
    expect(() =>
      boardRoomClientMessageSchema.parse({ type: "presence", selectionObjectId: null, extra: 1 }),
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
