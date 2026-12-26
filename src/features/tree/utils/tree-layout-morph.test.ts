import { describe, expect, it } from "vitest";
import {
  readTreeLayoutPositions,
  resetTreeLayoutPositions,
  saveTreeLayoutPositions,
  selectMorphStartPositions,
} from "./tree-layout-morph";

describe("selectMorphStartPositions", () => {
  it("uses the previous position for shared nodes that moved", () => {
    const starts = selectMorphStartPositions(
      [
        { id: "a", position: { x: 48, y: 48 } },
        { id: "b", position: { x: 234, y: 48 } },
        { id: "c", position: { x: 48, y: 340 } },
      ],
      { a: { x: 48, y: 340 }, b: { x: 234, y: 48 } },
      false,
    );
    expect(starts).toEqual({ a: { x: 48, y: 340 } });
  });

  it("disables starts under reduced motion and isolates family caches", () => {
    const moved = selectMorphStartPositions(
      [{ id: "a", position: { x: 48, y: 48 } }],
      { a: { x: 48, y: 340 } },
      true,
    );
    expect(moved).toEqual({});

    resetTreeLayoutPositions();
    saveTreeLayoutPositions("family-1", [{ id: "a", position: { x: 10, y: 20 } }]);
    expect(readTreeLayoutPositions("family-1")).toEqual({ a: { x: 10, y: 20 } });
    expect(readTreeLayoutPositions("family-2")).toEqual({});
    resetTreeLayoutPositions();
  });
});
