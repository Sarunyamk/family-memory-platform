import { describe, expect, it } from "vitest";
import { getTreeStorageScopeKey } from "./tree-viewport-storage";

describe("tree storage scope key", () => {
  it("uses one scope for the family tree", () => {
    expect(getTreeStorageScopeKey({ rootContext: "family", groupContext: null })).toBe("family");
  });

  it("isolates each group branch scope", () => {
    const groupA = getTreeStorageScopeKey({
      rootContext: "group",
      groupContext: "group-a",
    });
    const groupB = getTreeStorageScopeKey({
      rootContext: "group",
      groupContext: "group-b",
    });
    expect(groupA).toBe("group:group-a");
    expect(groupB).toBe("group:group-b");
    expect(groupA).not.toBe(groupB);
  });

  it("falls back to family when group context is missing", () => {
    expect(getTreeStorageScopeKey({ rootContext: "group", groupContext: null })).toBe("family");
  });
});
