import { describe, expect, it } from "vitest";
import {
  buildLifeBookColorDataAttributes,
  buildLifeBookColorStyle,
  resolveLifeBookColorPreview,
} from "./life-book-color";

describe("life book color view helpers", () => {
  it("resolves canonical color preview and readable tone", () => {
    expect(resolveLifeBookColorPreview(" F0E4CC ")).toEqual({
      isCustom: true,
      hex: "#f0e4cc",
      tone: "dark",
      pickerValue: "#f0e4cc",
    });
    expect(resolveLifeBookColorPreview("#223a30")).toEqual({
      isCustom: true,
      hex: "#223a30",
      tone: "light",
      pickerValue: "#223a30",
    });
  });

  it("falls back to the auto palette for null or invalid values", () => {
    const preview = resolveLifeBookColorPreview("rgb(1,2,3)");
    expect(preview.isCustom).toBe(false);
    expect(preview.hex).toBeNull();
    expect(preview.tone).toBeNull();
    expect(preview.pickerValue).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("builds CSS custom property style and data attributes", () => {
    expect(buildLifeBookColorStyle(null)).toBeUndefined();
    expect(buildLifeBookColorStyle("#ABCDEF")).toEqual({ "--book-custom": "#abcdef" });
    expect(buildLifeBookColorDataAttributes(null)).toEqual({ "data-book-custom": "false" });
    expect(buildLifeBookColorDataAttributes("#f0e4cc")).toEqual({
      "data-book-custom": "true",
      "data-book-ink": "dark",
    });
    expect(buildLifeBookColorDataAttributes("#223a30")).toEqual({
      "data-book-custom": "true",
      "data-book-ink": "light",
    });
  });
});
