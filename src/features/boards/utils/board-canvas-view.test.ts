import { describe, expect, it } from "vitest";
import {
  BOARD_CANVAS_FIT_PADDING,
  BOARD_CANVAS_MAX_ZOOM,
  BOARD_CANVAS_MIN_ZOOM,
  clampBoardCanvasZoom,
  computeBoardCanvasFitView,
  zoomBoardCanvasAtPoint,
} from "./board-canvas-view";

describe("board canvas view math", () => {
  it("clamps zoom to the supported canvas range", () => {
    expect(clampBoardCanvasZoom(0.001)).toBe(BOARD_CANVAS_MIN_ZOOM);
    expect(clampBoardCanvasZoom(99)).toBe(BOARD_CANVAS_MAX_ZOOM);
    expect(clampBoardCanvasZoom(Number.NaN)).toBe(1);
  });

  it("fits a single default sheet centered in the viewport", () => {
    const view = computeBoardCanvasFitView({
      sheets: [{ x: 0, y: 0, width: 960, height: 640 }],
      viewportWidth: 1200,
      viewportHeight: 800,
    });
    expect(view).toEqual({ zoom: 1, x: 120, y: 80 });
  });

  it("fits multiple scattered sheets including negative coordinates", () => {
    const sheets = [
      { x: -480, y: -320, width: 960, height: 640 },
      { x: 1056, y: 0, width: 960, height: 640 },
    ];
    const view = computeBoardCanvasFitView({
      sheets,
      viewportWidth: 1000,
      viewportHeight: 700,
    });
    const boundsWidth = 1056 + 960 + 480;
    const expectedZoom = Math.min(
      1,
      (1000 - BOARD_CANVAS_FIT_PADDING * 2) / boundsWidth,
      (700 - BOARD_CANVAS_FIT_PADDING * 2) / 1280,
    );
    expect(view.zoom).toBeCloseTo(expectedZoom, 5);
    const centerX = (-480 + 1056 + 960) / 2;
    const centerY = (-320 + 640) / 2;
    expect(view.x).toBeCloseTo(500 - centerX * view.zoom, 5);
    expect(view.y).toBeCloseTo(350 - centerY * view.zoom, 5);
  });

  it("uses a neutral fallback for an empty canvas", () => {
    expect(
      computeBoardCanvasFitView({ sheets: [], viewportWidth: 400, viewportHeight: 300 }),
    ).toEqual({ x: 200, y: 150, zoom: 0.5 });
  });

  it("keeps the world point under the pointer fixed while zooming", () => {
    const view = { x: 100, y: 60, zoom: 0.5 };
    const pointX = 320;
    const pointY = 240;
    const worldBefore = {
      x: (pointX - view.x) / view.zoom,
      y: (pointY - view.y) / view.zoom,
    };
    const next = zoomBoardCanvasAtPoint({ view, nextZoom: 1.1, pointX, pointY });
    expect(next.zoom).toBe(1.1);
    expect((pointX - next.x) / next.zoom).toBeCloseTo(worldBefore.x, 6);
    expect((pointY - next.y) / next.zoom).toBeCloseTo(worldBefore.y, 6);
  });
});
