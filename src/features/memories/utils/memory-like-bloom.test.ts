import { describe, expect, it } from "vitest";
import { nextMemoryLikeBloom } from "./memory-like-bloom";

describe("memory like bloom nonce", () => {
  it("starts at nonce 1 and increments on every confirmed toggle", () => {
    const first = nextMemoryLikeBloom(null, true);
    expect(first).toEqual({ nonce: 1, liked: true });
    const second = nextMemoryLikeBloom(first, false);
    expect(second).toEqual({ nonce: 2, liked: false });
  });

  it("keeps playing state aligned with the server response direction", () => {
    const liked = nextMemoryLikeBloom({ nonce: 4, liked: false }, true);
    expect(liked.nonce).toBe(5);
    expect(liked.liked).toBe(true);
  });
});
