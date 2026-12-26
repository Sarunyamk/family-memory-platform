import { describe, expect, it } from "vitest";
import { buildMemoriesQueryString } from "./build-memories-query-string";

describe("buildMemoriesQueryString", () => {
  it("omits the all status and encodes cursor/limit params", () => {
    expect(buildMemoriesQueryString({ status: "all", limit: 12 })).toBe("?limit=12");
    expect(buildMemoriesQueryString({ status: "archived", cursor: "a+b", limit: 12 })).toBe(
      "?status=archived&cursor=a%2Bb&limit=12",
    );
    expect(buildMemoriesQueryString({})).toBe("");
  });
});
