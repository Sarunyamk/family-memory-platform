import { describe, expect, it } from "vitest";
import { presenceInitials } from "./presence-initials";

describe("presenceInitials", () => {
  it("builds one or two letter initials from display names", () => {
    expect(presenceInitials("owner")).toBe("O");
    expect(presenceInitials("Mink Sarunya")).toBe("MS");
    expect(presenceInitials("  somchai   jaidee ")).toBe("SJ");
  });

  it("handles Thai names and empty input", () => {
    expect(presenceInitials("สมชาย")).toBe("ส");
    expect(presenceInitials("")).toBe("?");
    expect(presenceInitials("   ")).toBe("?");
  });
});
