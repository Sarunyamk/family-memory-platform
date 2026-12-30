import { describe, expect, it } from "vitest";
import {
  boardCropToPercentValues,
  isBoardCropFormDirty,
  validateBoardCropPercentValues,
} from "./board-object-crop-form";

describe("board object crop form helpers", () => {
  it("converts crops to percent text and back", () => {
    expect(boardCropToPercentValues(null)).toEqual({ x: "0", y: "0", width: "100", height: "100" });
    expect(boardCropToPercentValues({ x: 0.1, y: 0.2, width: 0.6, height: 0.5 })).toEqual({
      x: "10",
      y: "20",
      width: "60",
      height: "50",
    });
  });

  it("validates percentage bounds and full-frame as null crop", () => {
    expect(validateBoardCropPercentValues({ x: "0", y: "0", width: "100", height: "100" })).toEqual(
      { ok: true, crop: null },
    );
    expect(validateBoardCropPercentValues({ x: "10", y: "20", width: "60", height: "50" })).toEqual(
      { ok: true, crop: { x: 0.1, y: 0.2, width: 0.6, height: 0.5 } },
    );
    const invalid = validateBoardCropPercentValues({
      x: "10",
      y: "",
      width: "120",
      height: "50",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.x).toBeUndefined();
      expect(invalid.errors.y).toBe("invalid");
      expect(invalid.errors.width).toBe("invalid");
      expect(invalid.errors.height).toBeUndefined();
    }
    const tooSmall = validateBoardCropPercentValues({
      x: "10",
      y: "10",
      width: "0.5",
      height: "60",
    });
    expect(tooSmall.ok).toBe(false);
    if (!tooSmall.ok) {
      expect(tooSmall.errors.width).toBe("min_size");
      expect(tooSmall.errors.height).toBeUndefined();
    }
    const outside = validateBoardCropPercentValues({
      x: "80",
      y: "70",
      width: "30",
      height: "40",
    });
    expect(outside.ok).toBe(false);
    if (!outside.ok) {
      expect(outside.errors.width).toBe("out_of_bounds");
      expect(outside.errors.height).toBe("out_of_bounds");
    }
  });

  it("detects dirty state against the original crop", () => {
    expect(isBoardCropFormDirty(null, { x: "0", y: "0", width: "100", height: "100" })).toBe(false);
    expect(isBoardCropFormDirty(null, { x: "5", y: "0", width: "90", height: "100" })).toBe(true);
    expect(
      isBoardCropFormDirty(
        { x: 0.05, y: 0, width: 0.9, height: 1 },
        { x: "5", y: "0", width: "90", height: "100" },
      ),
    ).toBe(false);
  });
});
