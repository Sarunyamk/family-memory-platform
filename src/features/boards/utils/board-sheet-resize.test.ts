import { describe, expect, it } from "vitest";
import {
  clampBoardSheetHeight,
  clampBoardSheetWidth,
  resizeBoardSheetByDelta,
  resizeBoardSheetByKeyboard,
} from "./board-sheet-resize";

describe("board sheet resize helpers", () => {
  it("clamps sheet width and height to board limits and rounds", () => {
    expect(clampBoardSheetWidth(100)).toBe(320);
    expect(clampBoardSheetWidth(5000)).toBe(4096);
    expect(clampBoardSheetWidth(960.6)).toBe(961);
    expect(clampBoardSheetHeight(100)).toBe(240);
    expect(clampBoardSheetHeight(5000)).toBe(4096);
    expect(clampBoardSheetHeight(640.4)).toBe(640);
  });

  it("resizes by pointer delta adjusted for zoom and clamps", () => {
    expect(
      resizeBoardSheetByDelta({ width: 960, height: 640, deltaX: 100, deltaY: 60, zoom: 1 }),
    ).toEqual({
      width: 1060,
      height: 700,
    });
    expect(
      resizeBoardSheetByDelta({ width: 960, height: 640, deltaX: 100, deltaY: 60, zoom: 2 }),
    ).toEqual({
      width: 1010,
      height: 670,
    });
    expect(
      resizeBoardSheetByDelta({ width: 960, height: 640, deltaX: -2000, deltaY: -2000, zoom: 0 }),
    ).toEqual({
      width: 320,
      height: 240,
    });
    expect(
      resizeBoardSheetByDelta({ width: 4000, height: 4000, deltaX: 500, deltaY: 500, zoom: 1 }),
    ).toEqual({
      width: 4096,
      height: 4096,
    });
  });

  it("handles keyboard resize directions and ignores other keys", () => {
    expect(
      resizeBoardSheetByKeyboard({ width: 960, height: 640, key: "ArrowRight", step: 24 }),
    ).toEqual({
      width: 984,
      height: 640,
    });
    expect(
      resizeBoardSheetByKeyboard({ width: 960, height: 640, key: "ArrowLeft", step: 24 }),
    ).toEqual({
      width: 936,
      height: 640,
    });
    expect(
      resizeBoardSheetByKeyboard({ width: 960, height: 640, key: "ArrowDown", step: 120 }),
    ).toEqual({
      width: 960,
      height: 760,
    });
    expect(
      resizeBoardSheetByKeyboard({ width: 960, height: 240, key: "ArrowUp", step: 24 }),
    ).toEqual({
      width: 960,
      height: 240,
    });
    expect(
      resizeBoardSheetByKeyboard({ width: 960, height: 640, key: "Enter", step: 24 }),
    ).toBeNull();
  });
});
