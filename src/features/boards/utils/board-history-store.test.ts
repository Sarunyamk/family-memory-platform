import { describe, expect, it } from "vitest";
import type { BoardObjectView } from "../types";
import {
  boardSheetSnapshotsEqual,
  createBoardHistoryStore,
  pushBoardHistoryEntry,
  pushBoardSheetHistoryEntry,
  type BoardHistoryEntry,
} from "./board-history-store";

function textObject(objectId: string, revision: number): BoardObjectView {
  return {
    objectId,
    boardId: "22222222-2222-4222-8222-222222222222",
    creatorUserId: "33333333-3333-4333-8333-333333333333",
    creator: { userId: "33333333-3333-4333-8333-333333333333", displayName: "owner" },
    type: "text",
    transform: { x: 0, y: 0, width: 100, height: 60, rotation: 0 },
    layer: 0,
    locked: false,
    revision,
    payload: { text: "hello", color: "#223a30", fontSize: 24 },
    reactions: {
      objectId,
      viewerReaction: null,
      likeCount: 0,
      dislikeCount: 0,
      likedBy: [],
      dislikedBy: [],
    },
    createdAt: "2026-12-30T00:00:00.000Z",
    updatedAt: "2026-12-30T00:00:00.000Z",
  } as BoardObjectView;
}

describe("board history store", () => {
  it("keeps isolated undo/redo stacks and revisions per board", () => {
    const store = createBoardHistoryStore();
    const boardA = store.get("board-a");
    const boardB = store.get("board-b");
    pushBoardHistoryEntry(
      boardA,
      {
        id: "e1",
        objectId: "o1",
        kind: "transform",
        before: textObject("o1", 1),
        after: textObject("o1", 2),
      },
      50,
    );
    expect(store.get("board-a").undo).toHaveLength(1);
    expect(store.get("board-a").latestRevisions.get("o1")).toBe(2);
    expect(boardB.undo).toHaveLength(0);
    expect(boardB.latestRevisions.size).toBe(0);
  });

  it("clears redo on new entries, trims to max, and resets/removes a board", () => {
    const store = createBoardHistoryStore();
    const state = store.get("board-a");
    const redoEntry: BoardHistoryEntry = {
      id: "r1",
      objectId: "o1",
      kind: "payload",
      before: textObject("o1", 1),
      after: textObject("o1", 2),
    };
    state.redo.push(redoEntry);
    pushBoardHistoryEntry(
      state,
      {
        id: "e1",
        objectId: "o2",
        kind: "create",
        before: null,
        after: textObject("o2", 1),
      },
      2,
    );
    expect(state.redo).toHaveLength(0);
    expect(state.latestRevisions.get("o2")).toBe(1);
    pushBoardHistoryEntry(
      state,
      {
        id: "e2",
        objectId: "o1",
        kind: "delete",
        before: textObject("o1", 3),
        after: null,
      },
      2,
    );
    pushBoardHistoryEntry(
      state,
      {
        id: "e3",
        objectId: "o3",
        kind: "layer",
        before: textObject("o3", 4),
        after: textObject("o3", 5),
      },
      2,
    );
    expect(state.undo.map((entry) => entry.id)).toEqual(["e2", "e3"]);
    expect(state.latestRevisions.has("o1")).toBe(false);
    store.clear("board-a");
    expect(store.get("board-a").undo).toHaveLength(0);
    expect(store.get("board-a").latestRevisions.size).toBe(0);
    store.remove("board-a");
    expect(store.get("board-a").undo).toHaveLength(0);
  });

  it("shares one per-board stack between sheet placement and object entries", () => {
    const store = createBoardHistoryStore();
    const state = store.get("board-a");
    const before = { x: 0, y: 0, width: 960, height: 640 };
    const after = { x: 96, y: 48, width: 960, height: 640 };
    expect(boardSheetSnapshotsEqual(before, { ...before })).toBe(true);
    expect(boardSheetSnapshotsEqual(before, after)).toBe(false);
    const entry = pushBoardSheetHistoryEntry({
      state,
      before,
      after,
      maxEntries: 50,
    });
    expect(entry.kind).toBe("sheet");
    expect(state.undo[0]).toEqual(entry);
    expect(state.latestRevisions.size).toBe(0);
    state.redo.push({
      id: "r1",
      objectId: "o1",
      kind: "payload",
      before: textObject("o1", 1),
      after: textObject("o1", 2),
    });
    pushBoardSheetHistoryEntry({
      state,
      before: after,
      after: before,
      maxEntries: 50,
    });
    expect(state.redo).toHaveLength(0);
    pushBoardHistoryEntry(
      state,
      {
        id: "e3",
        objectId: "o1",
        kind: "transform",
        before: textObject("o1", 1),
        after: textObject("o1", 2),
      },
      50,
    );
    expect(state.undo.map((item) => item.kind)).toEqual(["sheet", "sheet", "transform"]);
  });
});
