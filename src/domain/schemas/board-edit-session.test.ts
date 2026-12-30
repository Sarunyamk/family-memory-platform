import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  boardEditSessionAcquireInputSchema,
  boardEditSessionReleaseInputSchema,
  boardEditSessionRenewInputSchema,
  boardEditSessionSummarySchema,
  boardEditSessionViewSchema,
} from "./board-edit-session";

describe("board edit session schemas", () => {
  it("validates strict acquire/renew/release payloads", () => {
    const clientInstanceId = randomUUID();
    const connectionId = randomUUID();
    expect(boardEditSessionAcquireInputSchema.parse({ clientInstanceId })).toEqual({
      clientInstanceId,
    });
    expect(boardEditSessionAcquireInputSchema.parse({ clientInstanceId, connectionId })).toEqual({
      clientInstanceId,
      connectionId,
    });
    expect(() => boardEditSessionAcquireInputSchema.parse({})).toThrow();
    expect(() =>
      boardEditSessionAcquireInputSchema.parse({ clientInstanceId, extra: true }),
    ).toThrow();
    expect(() =>
      boardEditSessionAcquireInputSchema.parse({ clientInstanceId, connectionId: "nope" }),
    ).toThrow();

    const editSessionId = randomUUID();
    expect(boardEditSessionRenewInputSchema.parse({ editSessionId, clientInstanceId })).toEqual({
      editSessionId,
      clientInstanceId,
    });
    expect(
      boardEditSessionRenewInputSchema.parse({ editSessionId, clientInstanceId, connectionId }),
    ).toEqual({ editSessionId, clientInstanceId, connectionId });
    expect(boardEditSessionReleaseInputSchema.parse({ editSessionId, clientInstanceId })).toEqual({
      editSessionId,
      clientInstanceId,
    });
    expect(() =>
      boardEditSessionRenewInputSchema.parse({ editSessionId, clientInstanceId: "nope" }),
    ).toThrow();
  });

  it("validates session views and active summary items", () => {
    const view = boardEditSessionViewSchema.parse({
      editSessionId: randomUUID(),
      objectId: randomUUID(),
      objectRevision: 3,
      expiresAt: "2026-12-30T00:00:30.000Z",
    });
    expect(view.objectRevision).toBe(3);
    expect(() => boardEditSessionViewSchema.parse({ ...view, objectRevision: 0 })).toThrow();

    const session = boardEditSessionSummarySchema.parse({
      sessions: [
        {
          objectId: randomUUID(),
          editSessionId: randomUUID(),
          actorUserId: randomUUID(),
          actorDisplayName: "owner",
          expiresAt: "2026-12-30T00:00:30.000Z",
        },
      ],
    });
    expect(session.sessions).toHaveLength(1);
  });
});
