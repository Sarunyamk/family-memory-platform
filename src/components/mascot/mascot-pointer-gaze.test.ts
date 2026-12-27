import { describe, expect, it } from "vitest";
import {
  MASCOT_POINTER_GAZE_MAX_SVG_UNITS,
  computeMascotPointerGazeOffset,
  isMascotPointerGazePointerType,
  resolveMascotPointerGazeAnchor,
} from "./mascot-pointer-gaze";

describe("mascot pointer gaze math", () => {
  it("anchors gaze on the eye line of the mascot viewBox", () => {
    expect(resolveMascotPointerGazeAnchor({ left: 100, top: 50, width: 300, height: 420 })).toEqual(
      { x: 250, y: 210 },
    );
  });

  it("looks toward the pointer and clamps radially to 4 SVG units", () => {
    const anchor = { centerX: 250, centerY: 210 };
    const nearRight = computeMascotPointerGazeOffset({
      ...anchor,
      pointerX: 470,
      pointerY: 100,
    });
    expect(nearRight.x).toBeGreaterThan(0);
    expect(nearRight.y).toBeLessThan(0);
    expect(Math.hypot(nearRight.x, nearRight.y)).toBeLessThanOrEqual(
      MASCOT_POINTER_GAZE_MAX_SVG_UNITS,
    );

    const farRight = computeMascotPointerGazeOffset({
      ...anchor,
      pointerX: 1400,
      pointerY: 210,
    });
    expect(farRight).toEqual({ x: 4, y: 0 });

    const farLeftUp = computeMascotPointerGazeOffset({
      ...anchor,
      pointerX: -800,
      pointerY: -900,
    });
    expect(Math.abs(farLeftUp.x)).toBeLessThanOrEqual(4);
    expect(Math.abs(farLeftUp.y)).toBeLessThanOrEqual(4);
    const farMagnitude = Math.hypot(farLeftUp.x, farLeftUp.y);
    expect(farMagnitude).toBeGreaterThan(3.9);
    expect(farMagnitude).toBeLessThanOrEqual(4);
  });

  it("returns centered gaze at the anchor or with non-finite/degenerate input", () => {
    expect(
      computeMascotPointerGazeOffset({ centerX: 10, centerY: 20, pointerX: 10, pointerY: 20 }),
    ).toEqual({ x: 0, y: 0 });
    expect(
      computeMascotPointerGazeOffset({
        centerX: 0,
        centerY: 0,
        pointerX: Number.POSITIVE_INFINITY,
        pointerY: 10,
      }),
    ).toEqual({ x: 0, y: 0 });
    expect(
      computeMascotPointerGazeOffset({
        centerX: 0,
        centerY: 0,
        pointerX: 100,
        pointerY: 0,
        maxOffset: 0,
      }),
    ).toEqual({ x: 0, y: 0 });
  });

  it("only follows mouse pointers", () => {
    expect(isMascotPointerGazePointerType("mouse")).toBe(true);
    expect(isMascotPointerGazePointerType("touch")).toBe(false);
    expect(isMascotPointerGazePointerType("pen")).toBe(false);
  });
});
