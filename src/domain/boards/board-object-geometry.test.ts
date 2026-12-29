import { describe, expect, it } from "vitest";
import {
  fitReplacementBoardObjectTransform,
  isBoardObjectAspectCompatible,
  isBoardObjectTransformWithinSheet,
  mergeBoardObjectTransformPatch,
  rotatedBoardObjectBounds,
} from "./board-object-geometry";

describe("board object geometry", () => {
  it("computes rotated axis-aligned bounds around the object center", () => {
    expect(rotatedBoardObjectBounds({ x: 10, y: 20, width: 100, height: 50, rotation: 0 })).toEqual(
      { minX: 10, maxX: 110, minY: 20, maxY: 70 },
    );
    const rotated = rotatedBoardObjectBounds({
      x: 50,
      y: 50,
      width: 100,
      height: 40,
      rotation: 90,
    });
    expect(rotated.minX).toBeCloseTo(80, 6);
    expect(rotated.maxX).toBeCloseTo(120, 6);
    expect(rotated.minY).toBeCloseTo(20, 6);
    expect(rotated.maxY).toBeCloseTo(120, 6);
    const flipped = rotatedBoardObjectBounds({
      x: 0,
      y: 0,
      width: 100,
      height: 40,
      rotation: 180,
    });
    expect(flipped.minX).toBeCloseTo(0, 6);
    expect(flipped.maxX).toBeCloseTo(100, 6);
    expect(flipped.minY).toBeCloseTo(0, 6);
    expect(flipped.maxY).toBeCloseTo(40, 6);
  });

  it("requires rotated bounds inside the sheet with floating tolerance", () => {
    const sheet = { width: 320, height: 240 };
    expect(
      isBoardObjectTransformWithinSheet(
        { x: 0, y: 0, width: 320, height: 240, rotation: 0 },
        sheet,
      ),
    ).toBe(true);
    expect(
      isBoardObjectTransformWithinSheet(
        { x: 320 - 100, y: 10, width: 100, height: 40, rotation: 0 },
        sheet,
      ),
    ).toBe(true);
    expect(
      isBoardObjectTransformWithinSheet(
        { x: 320 - 100, y: 10, width: 100, height: 40, rotation: 45 },
        sheet,
      ),
    ).toBe(false);
    expect(
      isBoardObjectTransformWithinSheet(
        { x: 0, y: 0, width: 320, height: 240, rotation: 0.0000001 },
        sheet,
      ),
    ).toBe(true);
  });

  it("checks aspect ratio compatibility within tolerance", () => {
    expect(isBoardObjectAspectCompatible(800, 600, 4 / 3)).toBe(true);
    expect(isBoardObjectAspectCompatible(792, 600, 4 / 3)).toBe(true);
    expect(isBoardObjectAspectCompatible(780, 600, 4 / 3)).toBe(false);
    expect(isBoardObjectAspectCompatible(100, 100, 1)).toBe(true);
    expect(isBoardObjectAspectCompatible(0, 100, 1)).toBe(false);
    expect(isBoardObjectAspectCompatible(100, 100, 0)).toBe(false);
    expect(isBoardObjectAspectCompatible(Number.NaN, 100, 1)).toBe(false);
  });

  it("merges transform patches and fits replacement images inside old bounds", () => {
    const base = { x: 10, y: 20, width: 100, height: 80, rotation: 15 };
    expect(mergeBoardObjectTransformPatch(base, { width: 120, rotation: -10 })).toEqual({
      x: 10,
      y: 20,
      width: 120,
      height: 80,
      rotation: -10,
    });
    expect(mergeBoardObjectTransformPatch(base, { x: 30 })).toEqual({
      ...base,
      x: 30,
    });

    const wide = fitReplacementBoardObjectTransform({
      oldTransform: { x: 100, y: 100, width: 200, height: 200, rotation: 0 },
      aspectRatio: 2,
    });
    expect(wide).toEqual({ x: 100, y: 150, width: 200, height: 100, rotation: 0 });
    const tall = fitReplacementBoardObjectTransform({
      oldTransform: { x: 100, y: 100, width: 200, height: 200, rotation: 30 },
      aspectRatio: 0.5,
    });
    expect(tall.x).toBeCloseTo(150, 6);
    expect(tall.y).toBeCloseTo(100, 6);
    expect(tall.width).toBeCloseTo(100, 6);
    expect(tall.height).toBeCloseTo(200, 6);
    expect(tall.rotation).toBe(30);
    const contained = fitReplacementBoardObjectTransform({
      oldTransform: { x: 10, y: 20, width: 300, height: 200, rotation: 0 },
      aspectRatio: 4 / 3,
    });
    expect(contained.x).toBeCloseTo(10 + (300 - 200 * (4 / 3)) / 2, 6);
    expect(contained.y).toBeCloseTo(20, 6);
    expect(contained.width).toBeCloseTo(200 * (4 / 3), 6);
    expect(contained.height).toBeCloseTo(200, 6);
  });
});
