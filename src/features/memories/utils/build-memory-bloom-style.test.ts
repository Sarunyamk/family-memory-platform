import { describe, expect, it } from "vitest";
import { MOTION_LEVELS, MOTION_MOODS } from "@/lib/constants/ui/motion";
import { buildMemoryBloomStyle } from "./build-memory-bloom-style";

function vars(style: ReturnType<typeof buildMemoryBloomStyle>): Record<string, string> {
  return style as Record<string, string>;
}

describe("buildMemoryBloomStyle", () => {
  it("uses the reflective mood duration/ease and micro-level stagger", () => {
    const first = vars(buildMemoryBloomStyle(0));
    expect(first["--memory-bloom-duration"]).toBe(`${MOTION_MOODS.reflective.seconds}s`);
    expect(first["--memory-bloom-ease"]).toBe("ease-in-out");
    expect(first["--memory-bloom-delay"]).toBe("0s");

    const second = vars(buildMemoryBloomStyle(1));
    expect(second["--memory-bloom-delay"]).toBe(`${MOTION_LEVELS.micro.seconds}s`);
  });

  it("wraps stagger steps and handles negative indices", () => {
    expect(vars(buildMemoryBloomStyle(4))["--memory-bloom-delay"]).toBe("0s");
    expect(vars(buildMemoryBloomStyle(-1))["--memory-bloom-delay"]).toBe(
      `${3 * MOTION_LEVELS.micro.seconds}s`,
    );
  });
});
