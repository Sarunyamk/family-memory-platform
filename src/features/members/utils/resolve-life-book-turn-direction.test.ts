import { describe, expect, it } from "vitest";
import { resolveLifeBookTurnDirection } from "./resolve-life-book-turn-direction";

describe("resolveLifeBookTurnDirection", () => {
  it("returns next/prev for page changes", () => {
    expect(resolveLifeBookTurnDirection(0, 1)).toBe("next");
    expect(resolveLifeBookTurnDirection(2, 1)).toBe("prev");
  });

  it("returns null when the page does not change", () => {
    expect(resolveLifeBookTurnDirection(1, 1)).toBeNull();
    expect(resolveLifeBookTurnDirection(0, 0)).toBeNull();
  });
});
