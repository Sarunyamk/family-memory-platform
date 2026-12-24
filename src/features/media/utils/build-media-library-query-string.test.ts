import { describe, expect, it } from "vitest";
import { buildMediaLibraryQueryString } from "./build-media-library-query-string";

describe("buildMediaLibraryQueryString", () => {
  it("omits empty values and serializes provided filters", () => {
    expect(buildMediaLibraryQueryString({})).toBe("");
    expect(buildMediaLibraryQueryString({ query: "   " })).toBe("");
    expect(
      buildMediaLibraryQueryString({
        query: " ภาพครอบครัว ",
        status: "hidden",
        limit: 12,
        cursor: "abc.def",
      }),
    ).toBe(
      "?query=%E0%B8%A0%E0%B8%B2%E0%B8%9E%E0%B8%84%E0%B8%A3%E0%B8%AD%E0%B8%9A%E0%B8%84%E0%B8%A3%E0%B8%B1%E0%B8%A7&status=hidden&cursor=abc.def&limit=12",
    );
  });
});
