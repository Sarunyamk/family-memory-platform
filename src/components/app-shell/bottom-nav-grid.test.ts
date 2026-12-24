import { describe, expect, it } from "vitest";
import { getBottomNavGridClass } from "./bottom-nav-grid";

describe("getBottomNavGridClass", () => {
  it("keeps five columns for larger nav sets and scales down for one to four items", () => {
    expect(getBottomNavGridClass(1)).toBe("grid-cols-1");
    expect(getBottomNavGridClass(2)).toBe("grid-cols-2");
    expect(getBottomNavGridClass(3)).toBe("grid-cols-3");
    expect(getBottomNavGridClass(4)).toBe("grid-cols-4");
    expect(getBottomNavGridClass(5)).toBe("grid-cols-5");
    expect(getBottomNavGridClass(6)).toBe("grid-cols-5");
  });
});
