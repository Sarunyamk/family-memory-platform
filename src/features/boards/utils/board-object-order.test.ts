import { describe, expect, it } from "vitest";
import type { BoardObjectView } from "../types";
import {
  buildBoardObjectLayerIndices,
  compareBoardObjectsByLayer,
  sortBoardObjectsByLayer,
} from "./board-object-order";

function object(
  objectId: string,
  layer: number,
  createdAt = "2026-12-29T00:00:00.000Z",
): BoardObjectView {
  return {
    objectId,
    boardId: "board-1",
    creatorUserId: "user-1",
    creator: { userId: "user-1", displayName: "Owner" },
    type: "text",
    transform: { x: 0, y: 0, width: 100, height: 50, rotation: 0 },
    layer,
    locked: false,
    revision: 1,
    createdAt,
    updatedAt: createdAt,
    payload: { text: "note", color: "#ffffff", fontSize: 24 },
    reactions: {
      objectId,
      viewerReaction: null,
      likeCount: 0,
      dislikeCount: 0,
      likedBy: [],
      dislikedBy: [],
    },
  };
}

describe("board object layer ordering", () => {
  it("sorts by layer, createdAt, then objectId without mutating input", () => {
    const items = [
      object("c", 2),
      object("b", 1, "2026-12-29T00:00:02.000Z"),
      object("a", 1, "2026-12-29T00:00:01.000Z"),
      object("d", 1, "2026-12-29T00:00:01.000Z"),
    ];
    const sorted = sortBoardObjectsByLayer(items);
    expect(sorted.map((item) => item.objectId)).toEqual(["a", "d", "b", "c"]);
    expect(items.map((item) => item.objectId)).toEqual(["c", "b", "a", "d"]);
    expect(compareBoardObjectsByLayer(items[0]!, items[1]!)).toBeGreaterThan(0);
  });

  it("maps sorted objects to positive z-index ranks", () => {
    const indices = buildBoardObjectLayerIndices([object("front", 10), object("back", -5)]);
    expect(indices.get("back")).toBe(1);
    expect(indices.get("front")).toBe(2);
  });
});
