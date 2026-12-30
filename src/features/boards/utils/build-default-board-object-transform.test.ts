import { describe, expect, it } from "vitest";
import { buildDefaultBoardObjectTransform } from "./build-default-board-object-transform";

describe("buildDefaultBoardObjectTransform", () => {
  it("centers new sticky and sticker objects on the sheet", () => {
    expect(
      buildDefaultBoardObjectTransform({
        sheetWidth: 960,
        sheetHeight: 640,
        width: 260,
        height: 180,
      }),
    ).toEqual({ x: 350, y: 230, width: 260, height: 180, rotation: 0 });
    expect(
      buildDefaultBoardObjectTransform({
        sheetWidth: 960,
        sheetHeight: 640,
        width: 120,
        height: 120,
      }),
    ).toEqual({ x: 420, y: 260, width: 120, height: 120, rotation: 0 });
  });

  it("clamps oversized defaults to smaller sheets", () => {
    const transform = buildDefaultBoardObjectTransform({
      sheetWidth: 320,
      sheetHeight: 240,
      width: 380,
      height: 300,
    });
    expect(transform).toEqual({
      x: 0,
      y: 0,
      width: 320,
      height: 240,
      rotation: 0,
    });
  });
});
