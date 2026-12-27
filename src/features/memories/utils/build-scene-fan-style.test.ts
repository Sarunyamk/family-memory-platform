import { describe, expect, it } from "vitest";
import { buildSceneFanStyle } from "./build-scene-fan-style";

function vars(style: ReturnType<typeof buildSceneFanStyle>): Record<string, string> {
  return style as Record<string, string>;
}

describe("buildSceneFanStyle", () => {
  it("keeps a single card centred and pulls selected cards to the front", () => {
    const single = vars(buildSceneFanStyle(0, 1, false));
    expect(single["--scene-fan-transform"]).toContain("translate(0px, 0px) rotate(0deg)");
    expect(single["--scene-fan-z"]).toBe("1");

    const selected = vars(buildSceneFanStyle(0, 5, true));
    expect(selected["--scene-fan-transform"]).toContain(
      "translate(0px, -24px) rotate(0deg) scale(1.08)",
    );
    expect(selected["--scene-fan-z"]).toBe("6");
  });

  it("spreads cards symmetrically with bounded angles and large-list spread", () => {
    const left = vars(buildSceneFanStyle(0, 5, false));
    const center = vars(buildSceneFanStyle(2, 5, false));
    const right = vars(buildSceneFanStyle(4, 5, false));
    expect(left["--scene-fan-transform"]).toContain("translate(-104px, 14px) rotate(-16deg)");
    expect(center["--scene-fan-transform"]).toContain("translate(0px, 0px) rotate(0deg)");
    expect(right["--scene-fan-transform"]).toContain("translate(104px, 14px) rotate(16deg)");
    expect(left["--scene-fan-z"]).toBe("1");
    expect(right["--scene-fan-z"]).toBe("5");

    const many = Array.from({ length: 22 }, (_, index) =>
      vars(buildSceneFanStyle(index, 22, false)),
    );
    const first = many[0] ?? {};
    const last = many[21] ?? {};
    const firstX = Number(first["--scene-fan-transform"]?.match(/translate\((-?[\d.]+)px/)?.[1]);
    const lastX = Number(last["--scene-fan-transform"]?.match(/translate\((-?[\d.]+)px/)?.[1]);
    expect(Math.abs(firstX)).toBeLessThanOrEqual(104);
    expect(lastX).toBeLessThanOrEqual(104);
    expect(first["--scene-fan-rotation"]).toBe("-16deg");
    expect(last["--scene-fan-rotation"]).toBe("16deg");
  });
});
