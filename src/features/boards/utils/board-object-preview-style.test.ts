import { describe, expect, it } from "vitest";
import {
  buildBoardObjectCropStyle,
  buildBoardObjectFontSizeCqw,
  buildBoardObjectPlacementStyle,
  buildBoardSheetStyle,
  buildBoardStageStyle,
  buildBoardStickyObjectStyle,
  buildBoardTextObjectStyle,
} from "./board-object-preview-style";

const TRANSFORM = { x: 96, y: 64, width: 480, height: 320, rotation: 12 };

describe("board object preview styles", () => {
  it("converts sheet-relative transforms to percentages and keeps rotation", () => {
    const style = buildBoardObjectPlacementStyle({
      transform: TRANSFORM,
      sheetWidth: 960,
      sheetHeight: 640,
      zIndex: 3,
    });
    expect(style.left).toBe("10%");
    expect(style.top).toBe("10%");
    expect(style.width).toBe("50%");
    expect(style.height).toBe("50%");
    expect(style.transform).toBe("rotate(12deg)");
    expect(style.zIndex).toBe(3);
  });

  it("maps crop rectangles and clamps font sizes to container query units", () => {
    expect(buildBoardObjectCropStyle({ x: 0.1, y: 0.2, width: 0.5, height: 0.4 })).toEqual({
      position: "absolute",
      left: "-20%",
      top: "-50%",
      width: "200%",
      height: "250%",
    });
    expect(buildBoardObjectCropStyle(null)).toEqual({ position: "absolute", inset: 0 });
    expect(buildBoardObjectFontSizeCqw(48, 960)).toBe("5cqw");
    expect(buildBoardObjectFontSizeCqw(1, 960)).toBe("0.8cqw");
    expect(buildBoardObjectFontSizeCqw(9999, 10)).toBe("40cqw");
  });

  it("builds text and sticky styles with payload colors and placement", () => {
    const text = buildBoardTextObjectStyle({
      transform: TRANSFORM,
      sheetWidth: 960,
      sheetHeight: 640,
      zIndex: 2,
      color: "#112233",
      fontSize: 32,
    });
    expect(text.color).toBe("#112233");
    expect(text.fontSize).toBe("3.3333333333333335cqw");
    expect(text.left).toBe("10%");
    expect(text.zIndex).toBe(2);

    const sticky = buildBoardStickyObjectStyle({
      transform: TRANSFORM,
      sheetWidth: 960,
      sheetHeight: 640,
      backgroundColor: "#ffeeaa",
      textColor: "#221100",
      fontSize: 24,
    });
    expect(sticky.backgroundColor).toBe("#ffeeaa");
    expect(sticky.color).toBe("#221100");
    expect(sticky.fontSize).toBe("2.5cqw");
  });

  it("derives stage aspect ratio and deterministic sheet tilts", () => {
    const stage = buildBoardStageStyle({ width: 960, height: 640 });
    expect(stage.aspectRatio).toBe("960 / 640");
    expect(stage["--board-stage-aspect"]).toBe(1.5);
    expect(buildBoardStageStyle({ width: 0, height: 0 })).toMatchObject({
      aspectRatio: "1 / 1",
      "--board-stage-aspect": 1,
    });

    expect(buildBoardSheetStyle(0)["--board-tilt"]).toBe("-0.8deg");
    expect(buildBoardSheetStyle(0)["--board-shuffle-x"]).toBe("18px");
    expect(buildBoardSheetStyle(1)["--board-shuffle-x"]).toBe("-18px");
    expect(buildBoardSheetStyle(1)["--board-shuffle-rotate"]).toBe("-1.8deg");
    expect(buildBoardSheetStyle(2)["--board-tilt"]).toBe("0deg");
    expect(buildBoardSheetStyle(4)["--board-tilt"]).toBe("0.8deg");
    expect(buildBoardSheetStyle(99)["--board-stagger"]).toBe("320ms");
  });
});
