import { describe, expect, it } from "vitest";
import { resolveMemorySceneDirection } from "./resolve-memory-scene-direction";

describe("resolveMemorySceneDirection", () => {
  it("returns forward/backward for prev/next scene navigation", () => {
    expect(resolveMemorySceneDirection(0, 1)).toBe("forward");
    expect(resolveMemorySceneDirection(2, 1)).toBe("backward");
  });

  it("returns initial when the scene index does not change", () => {
    expect(resolveMemorySceneDirection(1, 1)).toBe("initial");
    expect(resolveMemorySceneDirection(0, 0)).toBe("initial");
  });
});
