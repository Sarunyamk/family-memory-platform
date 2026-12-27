import { describe, expect, it } from "vitest";
import {
  BOOK_HANDOFF_DURATION_MS,
  buildBookHandoffFrame,
  clampBookHandoffProgress,
  easeBookHandoffProgress,
  isValidBookHandoffRect,
  resolveBookHandoffMode,
  toBookHandoffRect,
} from "./book-handoff";

describe("member card → Life Book cover handoff math", () => {
  it("interpolates the fixed overlay from source card rect to cover rect with ease-out", () => {
    const sourceRect = { left: 100, top: 80, width: 400, height: 200 };
    const targetRect = { left: 40, top: 500, width: 600, height: 236 };
    expect(buildBookHandoffFrame({ sourceRect, targetRect, progress: 0 })).toEqual({
      x: 100,
      y: 80,
      scaleX: 1,
      scaleY: 1,
    });
    expect(buildBookHandoffFrame({ sourceRect, targetRect, progress: 1 })).toEqual({
      x: 40,
      y: 500,
      scaleX: 1.5,
      scaleY: 1.18,
    });
    expect(buildBookHandoffFrame({ sourceRect, targetRect, progress: 0.5 })).toEqual({
      x: 47.5,
      y: 447.5,
      scaleX: 1.44,
      scaleY: 1.16,
    });
  });

  it("rejects invalid rects and normalizes DOM rects", () => {
    const sourceRect = { left: 100, top: 80, width: 400, height: 200 };
    expect(
      buildBookHandoffFrame({
        sourceRect: { left: 0, top: 0, width: 0, height: 20 },
        targetRect: sourceRect,
        progress: 0.5,
      }),
    ).toBeNull();
    expect(
      buildBookHandoffFrame({
        sourceRect,
        targetRect: { left: 0, top: 0, width: 100, height: Number.NaN },
        progress: 0.5,
      }),
    ).toBeNull();
    expect(isValidBookHandoffRect(null)).toBe(false);
    expect(toBookHandoffRect(null)).toBeNull();
    expect(toBookHandoffRect({ left: 1, top: 2, width: 0, height: 9 })).toBeNull();
    expect(toBookHandoffRect({ left: 1, top: 2, width: 30, height: 40 })).toEqual({
      left: 1,
      top: 2,
      width: 30,
      height: 40,
    });
  });

  it("clamps elapsed progress and eases monotonically", () => {
    expect(BOOK_HANDOFF_DURATION_MS).toBe(420);
    expect(clampBookHandoffProgress(-10)).toBe(0);
    expect(clampBookHandoffProgress(Number.NaN)).toBe(0);
    expect(clampBookHandoffProgress(BOOK_HANDOFF_DURATION_MS / 2)).toBe(0.5);
    expect(clampBookHandoffProgress(BOOK_HANDOFF_DURATION_MS * 2)).toBe(1);
    expect(easeBookHandoffProgress(0)).toBe(0);
    expect(easeBookHandoffProgress(0.5)).toBe(0.875);
    expect(easeBookHandoffProgress(1)).toBe(1);
    expect(easeBookHandoffProgress(2)).toBe(1);
    expect(easeBookHandoffProgress(-1)).toBe(0);
    expect(easeBookHandoffProgress(Number.NaN)).toBe(0);
    expect(easeBookHandoffProgress(0.25)).toBeLessThan(easeBookHandoffProgress(0.75));
  });

  it("selects morph, open-scroll, focus-scroll, or fallback modes", () => {
    const base = {
      reduceMotion: false,
      isBookOpen: false,
      hasValidSource: true,
      hasReader: true,
      hasCover: true,
    };
    expect(resolveBookHandoffMode({ ...base, hasReader: false })).toBe("unhandled");
    expect(resolveBookHandoffMode({ ...base, isBookOpen: true })).toBe("focus-scroll");
    expect(resolveBookHandoffMode({ ...base, isBookOpen: true, reduceMotion: true })).toBe(
      "focus-scroll",
    );
    expect(resolveBookHandoffMode({ ...base, reduceMotion: true })).toBe("open-scroll");
    expect(resolveBookHandoffMode({ ...base, hasValidSource: false })).toBe("open-scroll");
    expect(resolveBookHandoffMode({ ...base, hasCover: false })).toBe("open-scroll");
    expect(resolveBookHandoffMode(base)).toBe("morph");
  });
});
