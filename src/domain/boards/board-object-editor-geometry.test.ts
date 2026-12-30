import { describe, expect, it } from "vitest";
import {
  moveBoardObjectBy,
  normalizeBoardObjectRotation,
  resizeBoardObjectFromPointer,
  rotateBoardObjectBy,
  rotateBoardObjectFromPointer,
  scaleBoardObjectAroundCenter,
  type BoardEditorTransform,
} from "./board-object-editor-geometry";

const SHEET = { width: 960, height: 640 };
const BASE: BoardEditorTransform = {
  x: 300,
  y: 200,
  width: 300,
  height: 200,
  rotation: 0,
};

describe("board object editor geometry", () => {
  it("normalizes rotation to (-180, 180]", () => {
    expect(normalizeBoardObjectRotation(370)).toBe(10);
    expect(normalizeBoardObjectRotation(-190)).toBe(170);
    expect(normalizeBoardObjectRotation(180)).toBe(-180);
    expect(normalizeBoardObjectRotation(Number.NaN)).toBe(0);
  });

  it("clamps moves to the rotated sheet bounds", () => {
    const moved = moveBoardObjectBy({
      transform: BASE,
      sheet: SHEET,
      deltaX: 5000,
      deltaY: -5000,
    });
    expect(moved.x).toBe(660);
    expect(moved.y).toBe(0);

    const rotated = { ...BASE, rotation: 30 };
    const edge = moveBoardObjectBy({
      transform: rotated,
      sheet: SHEET,
      deltaX: 5000,
      deltaY: 5000,
    });
    expect(edge.x + edge.width).toBeLessThanOrEqual(SHEET.width);
    expect(edge.y + edge.height).toBeLessThanOrEqual(SHEET.height);
  });

  it("scales around center and rejects sizes that no longer fit", () => {
    const bigger = scaleBoardObjectAroundCenter({
      transform: BASE,
      sheet: SHEET,
      factor: 1.5,
    });
    expect(bigger?.width).toBe(450);
    expect(bigger?.height).toBe(300);
    expect(bigger ? bigger.x + bigger.width / 2 : 0).toBe(450);
    expect(
      scaleBoardObjectAroundCenter({
        transform: { ...BASE, x: 0, y: 0, width: 900, height: 600 },
        sheet: SHEET,
        factor: 1.2,
      }),
    ).toBeNull();
  });

  it("rotates by step and from pointer while keeping bounds valid", () => {
    const stepped = rotateBoardObjectBy({ transform: BASE, sheet: SHEET, deltaDegrees: 15 });
    expect(stepped?.rotation).toBe(15);

    const centerX = BASE.x + BASE.width / 2;
    const centerY = BASE.y + BASE.height / 2;
    const rotated = rotateBoardObjectFromPointer({
      transform: BASE,
      sheet: SHEET,
      pointerStart: { x: centerX + 100, y: centerY },
      pointerCurrent: { x: centerX, y: centerY + 100 },
    });
    expect(rotated?.rotation).toBe(90);

    const tooCloseToEdge = rotateBoardObjectFromPointer({
      transform: { ...BASE, x: 0, y: 0, width: 900, height: 580, rotation: 0 },
      sheet: SHEET,
      pointerStart: { x: 450, y: 290 },
      pointerCurrent: { x: 450, y: 390 },
    });
    expect(tooCloseToEdge).toBeNull();
  });

  it("resizes from the bottom-right handle with pinning and aspect preservation", () => {
    const free = resizeBoardObjectFromPointer({
      transform: BASE,
      sheet: SHEET,
      pointerStart: { x: 600, y: 400 },
      pointerCurrent: { x: 700, y: 450 },
      preserveAspect: false,
    });
    expect(free).toEqual({ ...BASE, width: 400, height: 250 });
    expect(free?.x).toBe(300);
    expect(free?.y).toBe(200);

    const aspect = resizeBoardObjectFromPointer({
      transform: BASE,
      sheet: SHEET,
      pointerStart: { x: 600, y: 400 },
      pointerCurrent: { x: 700, y: 450 },
      preserveAspect: true,
    });
    expect(aspect).not.toBeNull();
    expect((aspect?.width ?? 0) / (aspect?.height ?? 1)).toBeCloseTo(BASE.width / BASE.height, 2);

    const rotated = resizeBoardObjectFromPointer({
      transform: { ...BASE, rotation: 20 },
      sheet: SHEET,
      pointerStart: { x: 600, y: 400 },
      pointerCurrent: { x: 700, y: 450 },
      preserveAspect: true,
    });
    expect(rotated).not.toBeNull();
    expect(rotated?.rotation).toBe(20);
  });
});
