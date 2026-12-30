import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signBoardRoomTicket } from "./sign-board-room-ticket";

describe("signBoardRoomTicket", () => {
  it("builds a deterministic short-lived ticket payload with the baseline TTL", () => {
    const jti = randomUUID();
    const params = {
      secret: "ticket-secret-".padEnd(32, "x"),
      boardId: randomUUID(),
      familyId: randomUUID(),
      userId: randomUUID(),
      sessionId: randomUUID(),
      displayName: "owner",
      nowSeconds: 1_800_000_000,
      jti,
    };
    const first = signBoardRoomTicket(params);
    const second = signBoardRoomTicket(params);
    expect(first.ticket).toBe(second.ticket);
    expect(first.payload).toMatchObject({
      v: 1,
      jti,
      boardId: params.boardId,
      familyId: params.familyId,
      userId: params.userId,
      sessionId: params.sessionId,
      iat: 1_800_000_000,
      exp: 1_800_000_060,
      displayName: "owner",
    });
    expect(first.ticket.startsWith("v1.")).toBe(true);
  });

  it("rejects non-UUID identifiers before signing", () => {
    expect(() =>
      signBoardRoomTicket({
        secret: "ticket-secret-".padEnd(32, "x"),
        boardId: "not-a-uuid",
        familyId: randomUUID(),
        userId: randomUUID(),
        sessionId: randomUUID(),
        displayName: "owner",
        nowSeconds: 1_800_000_000,
      }),
    ).toThrow();
  });
});
