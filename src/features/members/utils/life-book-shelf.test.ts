import { describe, expect, it } from "vitest";
import {
  formatShelfBookCount,
  resolveShelfBookInitial,
  resolveShelfPaletteClass,
  resolveShelfSizeClass,
  splitLifeBookShelfRows,
} from "./life-book-shelf";

describe("life book shelf helpers", () => {
  it("splits books into two shelf tiers without losing items", () => {
    expect(splitLifeBookShelfRows([])).toEqual([[], []]);
    expect(splitLifeBookShelfRows([1])).toEqual([[1], []]);
    expect(splitLifeBookShelfRows([1, 2, 3, 4, 5])).toEqual([
      [1, 2, 3],
      [4, 5],
    ]);
    expect(splitLifeBookShelfRows(["a", "b", "c", "d"])).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("cycles palette/size classes and formats labels", () => {
    expect(resolveShelfPaletteClass(0)).toBe("our-shelf-palette-1");
    expect(resolveShelfPaletteClass(7)).toBe("our-shelf-palette-2");
    expect(resolveShelfSizeClass(0)).toBe("our-shelf-size-1");
    expect(resolveShelfSizeClass(5)).toBe("our-shelf-size-2");
    expect(resolveShelfBookInitial("  มิ้น ")).toBe("ม");
    expect(resolveShelfBookInitial("   ")).toBe("?");
    expect(formatShelfBookCount(0)).toBe("ว่าง");
    expect(formatShelfBookCount(3)).toBe("3 เรื่อง");
  });
});
