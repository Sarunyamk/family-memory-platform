import { describe, expect, it } from "vitest";
import { findAddedScene } from "./find-added-scene";

const scene = (sceneId: string) => ({ sceneId });

describe("findAddedScene", () => {
  it("returns the newly added scene after an add mutation", () => {
    const existing = [scene("a")];
    const next = [scene("a"), scene("b")];
    expect(findAddedScene(existing, next)).toEqual({ sceneId: "b" });
  });

  it("returns null for edits/reorders/deletes without a new scene", () => {
    expect(findAddedScene([scene("a"), scene("b")], [scene("b"), scene("a")])).toBeNull();
    expect(findAddedScene([scene("a"), scene("b")], [scene("a")])).toBeNull();
  });
});
