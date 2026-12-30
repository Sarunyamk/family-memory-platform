import { describe, expect, it } from "vitest";
import { BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";
import { isBoardObjectTransformWithinSheet } from "@/domain/boards/board-object-geometry";
import { buildDefaultBoardImageTransform } from "./build-default-board-image-transform";

const SHEET = { sheetWidth: 960, sheetHeight: 640 };
const SHEET_SIZE = { width: 960, height: 640 };

describe("buildDefaultBoardImageTransform", () => {
  it("centers a portrait image inside the sheet and preserves aspect ratio", () => {
    const transform = buildDefaultBoardImageTransform({
      ...SHEET,
      mediaWidth: 640,
      mediaHeight: 800,
    });
    expect(transform.rotation).toBe(0);
    expect(transform.width / transform.height).toBeCloseTo(0.8, 2);
    expect(transform.x * 2 + transform.width).toBeCloseTo(SHEET.sheetWidth, 2);
    expect(transform.y * 2 + transform.height).toBeCloseTo(SHEET.sheetHeight, 2);
    expect(isBoardObjectTransformWithinSheet(transform, SHEET_SIZE)).toBe(true);
  });

  it("fits wide panoramas and very tall images while staying inside the sheet", () => {
    const wide = buildDefaultBoardImageTransform({
      ...SHEET,
      mediaWidth: 3000,
      mediaHeight: 300,
    });
    expect(wide.width / wide.height).toBeCloseTo(10, 2);
    expect(isBoardObjectTransformWithinSheet(wide, SHEET_SIZE)).toBe(true);

    const tall = buildDefaultBoardImageTransform({
      ...SHEET,
      mediaWidth: 300,
      mediaHeight: 3000,
    });
    expect(tall.width / tall.height).toBeCloseTo(0.1, 2);
    expect(isBoardObjectTransformWithinSheet(tall, SHEET_SIZE)).toBe(true);
  });

  it("falls back to a centered square when media dimensions are unavailable", () => {
    const transform = buildDefaultBoardImageTransform({
      ...SHEET,
      mediaWidth: null,
      mediaHeight: null,
    });
    expect(transform.width).toBe(transform.height);
    expect(transform.x).toBeCloseTo((SHEET.sheetWidth - transform.width) / 2, 2);
    expect(transform.y).toBeCloseTo((SHEET.sheetHeight - transform.height) / 2, 2);
  });

  it("still respects minimum object size for very small sheets", () => {
    const smallSheet = { sheetWidth: 320, sheetHeight: 240 };
    const smallSheetSize = { width: 320, height: 240 };
    const transform = buildDefaultBoardImageTransform({
      ...smallSheet,
      mediaWidth: 100,
      mediaHeight: 1000,
    });
    expect(transform.width).toBeGreaterThanOrEqual(BOARD_OBJECT_LIMITS.minSize);
    expect(transform.width / transform.height).toBeCloseTo(0.1, 2);
    expect(isBoardObjectTransformWithinSheet(transform, smallSheetSize)).toBe(true);
  });
});
