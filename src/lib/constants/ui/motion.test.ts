import { describe, expect, it } from "vitest";
import { MOTION_DURATIONS, MOTION_LEVELS, MOTION_MOODS, MOTION_SPRINGS } from "./motion";

describe("motion tokens", () => {
  it("keeps motion levels ordered from instant to cinematic", () => {
    expect(Object.keys(MOTION_LEVELS)).toEqual([
      "instant",
      "micro",
      "component",
      "signature",
      "cinematic",
    ]);
    expect(MOTION_LEVELS.instant.maxMs).toBe(100);
    expect(MOTION_LEVELS.micro.minMs).toBe(100);
    expect(MOTION_LEVELS.component.maxMs).toBe(400);
    expect(MOTION_LEVELS.signature.maxMs).toBe(800);
    expect(MOTION_LEVELS.cinematic.maxMs).toBe(2000);
    expect(MOTION_LEVELS.instant.seconds).toBeLessThan(MOTION_LEVELS.cinematic.seconds);
  });

  it("exposes mood directions and shared duration/spring tokens", () => {
    expect(Object.keys(MOTION_MOODS)).toEqual([
      "playful",
      "celebratory",
      "calm",
      "reflective",
      "neutral",
    ]);
    expect(MOTION_MOODS.reflective.seconds).toBeGreaterThan(MOTION_MOODS.neutral.seconds);
    expect(MOTION_DURATIONS.branch).toBeGreaterThanOrEqual(0.4);
    expect(MOTION_DURATIONS.branch).toBeLessThanOrEqual(0.8);
    expect(MOTION_SPRINGS.pill.type).toBe("spring");
  });
});
