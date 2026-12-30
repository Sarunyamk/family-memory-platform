import { describe, expect, it } from "vitest";
import { boardMoodDurationMs, buildBoardMoodStyle } from "./board-motion";

describe("board motion mood helpers", () => {
  it("maps motion moods to CSS duration/easing custom properties", () => {
    expect(buildBoardMoodStyle("playful")).toEqual({
      "--board-mood-duration": "0.42s",
      "--board-mood-ease": "ease-out",
    });
    expect(buildBoardMoodStyle("calm")).toEqual({
      "--board-mood-duration": "0.35s",
      "--board-mood-ease": "ease-in-out",
    });
    expect(buildBoardMoodStyle("reflective")).toEqual({
      "--board-mood-duration": "0.9s",
      "--board-mood-ease": "ease-in-out",
    });
  });

  it("converts mood durations to milliseconds for JS timers", () => {
    expect(boardMoodDurationMs("playful")).toBe(420);
    expect(boardMoodDurationMs("celebratory")).toBe(650);
    expect(boardMoodDurationMs("neutral")).toBe(220);
  });
});
