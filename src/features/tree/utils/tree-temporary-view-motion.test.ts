import { describe, expect, it } from "vitest";
import {
  buildTreeBoardReturnMotion,
  buildTreeTemporaryViewMotion,
} from "./tree-temporary-view-motion";

describe("tree temporary view motion", () => {
  it("fades and slides the temporary view in and out with motion enabled", () => {
    const motion = buildTreeTemporaryViewMotion(false);
    expect(motion.initial).toEqual({ opacity: 0, y: 12, scale: 0.985 });
    expect(motion.animate).toEqual({ opacity: 1, y: 0, scale: 1 });
    expect(motion.exit).toEqual({ opacity: 0, y: -8, scale: 0.99 });
    expect(motion.transition.duration).toBe(0.22);
    expect(motion.exitTransition.duration).toBe(0.18);
  });

  it("fades the board back in after the temporary view exits", () => {
    const motion = buildTreeBoardReturnMotion(false);
    expect(motion.hidden).toEqual({ opacity: 0 });
    expect(motion.visible).toEqual({ opacity: 1 });
    expect(motion.transition.duration).toBe(0.22);
  });

  it("uses instant static states under reduced motion", () => {
    const temp = buildTreeTemporaryViewMotion(true);
    expect(temp.initial).toBe(false);
    expect(temp.exit).toEqual({ opacity: 1, y: 0, scale: 1 });
    expect(temp.transition.duration).toBe(0);
    expect(temp.exitTransition.duration).toBe(0);

    const board = buildTreeBoardReturnMotion(true);
    expect(board.hidden).toEqual({ opacity: 1 });
    expect(board.visible).toEqual({ opacity: 1 });
    expect(board.transition.duration).toBe(0);
  });
});
