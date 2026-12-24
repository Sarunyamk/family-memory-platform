import { describe, expect, it } from "vitest";
import { resolveSafeNextPath } from "./resolve-safe-next-path";

describe("resolveSafeNextPath", () => {
  it("keeps safe same-origin relative paths", () => {
    expect(resolveSafeNextPath("/invite?token=abcdefghijklmnop")).toBe(
      "/invite?token=abcdefghijklmnop",
    );
    expect(resolveSafeNextPath("/")).toBe("/");
    expect(resolveSafeNextPath("/invite?token=abcdefghijklmnop#section")).toBe(
      "/invite?token=abcdefghijklmnop#section",
    );
    expect(resolveSafeNextPath(" /invite ")).toBe("/invite");
  });

  it("falls back to home for unsafe or looping destinations", () => {
    expect(resolveSafeNextPath(undefined)).toBe("/");
    expect(resolveSafeNextPath(null)).toBe("/");
    expect(resolveSafeNextPath("")).toBe("/");
    expect(resolveSafeNextPath("invite")).toBe("/");
    expect(resolveSafeNextPath("//evil.example/invite")).toBe("/");
    expect(resolveSafeNextPath("https://evil.example/invite")).toBe("/");
    expect(resolveSafeNextPath("/\\evil.example")).toBe("/");
    expect(resolveSafeNextPath("/login")).toBe("/");
    expect(resolveSafeNextPath("/login?next=/invite")).toBe("/");
    expect(resolveSafeNextPath("/api/health")).toBe("/");
    expect(resolveSafeNextPath("/invite\nX-Injected: 1")).toBe("/");
  });
});
