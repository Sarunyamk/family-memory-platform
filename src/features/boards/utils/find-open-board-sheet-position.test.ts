import { describe, expect, it } from "vitest";
import { findOpenBoardSheetPosition, type BoardSheetRect } from "./find-open-board-sheet-position";

function overlaps(a: BoardSheetRect, b: BoardSheetRect, margin = 0): boolean {
  return (
    a.x < b.x + b.width + margin &&
    a.x + a.width > b.x - margin &&
    a.y < b.y + b.height + margin &&
    a.y + a.height > b.y - margin
  );
}

describe("findOpenBoardSheetPosition", () => {
  it("places the first sheet at the origin", () => {
    expect(findOpenBoardSheetPosition({ sheets: [], width: 960, height: 640 })).toEqual({
      x: 0,
      y: 0,
    });
  });

  it("scatters sequential boards without overlapping existing sheets", () => {
    const sheets: BoardSheetRect[] = [];
    for (let index = 0; index < 5; index += 1) {
      const position = findOpenBoardSheetPosition({
        sheets,
        width: 960,
        height: 640,
      });
      const next = { ...position, width: 960, height: 640 };
      for (const existing of sheets) {
        expect(overlaps(next, existing, 64)).toBe(false);
      }
      sheets.push(next);
    }
    expect(sheets).toHaveLength(5);
  });

  it("returns deterministic positions for the same existing sheets", () => {
    const existing = [{ x: 0, y: 0, width: 960, height: 640 }];
    const first = findOpenBoardSheetPosition({ sheets: existing, width: 960, height: 640 });
    const second = findOpenBoardSheetPosition({ sheets: existing, width: 960, height: 640 });
    expect(first).toEqual(second);
    expect(Number.isInteger(first.x)).toBe(true);
    expect(Number.isInteger(first.y)).toBe(true);
  });

  it("finds a free slot around arbitrary moved sheets and respects sheet bounds", () => {
    const existing = [
      { x: -480, y: -320, width: 960, height: 640 },
      { x: 600, y: -320, width: 960, height: 640 },
    ];
    const position = findOpenBoardSheetPosition({ sheets: existing, width: 960, height: 640 });
    const candidate = { ...position, width: 960, height: 640 };
    for (const sheet of existing) {
      expect(overlaps(candidate, sheet, 64)).toBe(false);
    }
    expect(position.x).toBeGreaterThanOrEqual(-100_000);
    expect(position.y).toBeGreaterThanOrEqual(-100_000);
  });
});
