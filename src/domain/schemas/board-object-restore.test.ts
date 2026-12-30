import { describe, expect, it } from "vitest";
import {
  deletedBoardObjectSnapshotSchema,
  restoreDeletedBoardObjectInputSchema,
} from "./board-object-restore";

const ids = {
  family: "11111111-1111-4111-8111-111111111111",
  board: "22222222-2222-4222-8222-222222222222",
  object: "33333333-3333-4333-8333-333333333333",
  creator: "44444444-4444-4444-8444-444444444444",
  reactor: "55555555-5555-4555-8555-555555555555",
};

const snapshot = {
  familyId: ids.family,
  boardId: ids.board,
  object: {
    id: ids.object,
    creatorUserId: ids.creator,
    type: "text",
    x: 10,
    y: 20,
    width: 300,
    height: 120,
    rotation: 0,
    layer: 2,
    locked: false,
    payload: { text: "สวัสดี", color: "#223a30", fontSize: 24 },
    mediaId: null,
    memberId: null,
    revision: 3,
    createdAt: "2026-12-30T00:00:00.000Z",
  },
  reactions: [{ userId: ids.reactor, reaction: "like", createdAt: "2026-12-30T00:01:00.000Z" }],
};

describe("board object restore schemas", () => {
  it("validates the restore request and stored delete snapshot", () => {
    expect(restoreDeletedBoardObjectInputSchema.parse({ objectId: ids.object })).toEqual({
      objectId: ids.object,
    });
    expect(() => restoreDeletedBoardObjectInputSchema.parse({ objectId: "nope" })).toThrow();
    expect(() =>
      restoreDeletedBoardObjectInputSchema.parse({ objectId: ids.object, extra: true }),
    ).toThrow();
    expect(deletedBoardObjectSnapshotSchema.parse(snapshot)).toEqual(snapshot);
  });

  it("rejects corrupt snapshots and unknown reactions", () => {
    expect(() =>
      deletedBoardObjectSnapshotSchema.parse({
        ...snapshot,
        object: { ...snapshot.object, createdAt: "not-a-date" },
      }),
    ).toThrow();
    expect(() =>
      deletedBoardObjectSnapshotSchema.parse({
        ...snapshot,
        reactions: [{ ...snapshot.reactions[0], reaction: "love" }],
      }),
    ).toThrow();
    expect(() =>
      deletedBoardObjectSnapshotSchema.parse({
        ...snapshot,
        object: { ...snapshot.object, type: "video" },
      }),
    ).toThrow();
  });
});
