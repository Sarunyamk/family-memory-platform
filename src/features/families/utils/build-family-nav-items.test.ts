import { describe, expect, it } from "vitest";
import { buildFamilyNavItems, buildHomeOnlyNavItems } from "./build-family-nav-items";

describe("buildFamilyNavItems", () => {
  it("links home, the member directory, the family tree, Life Book shelf, boards, and memories", () => {
    expect(buildFamilyNavItems("family-1")).toEqual([
      { id: "home", label: "หน้าหลัก", href: "/" },
      { id: "members", label: "สมาชิก", href: "/families/family-1/members" },
      { id: "tree", label: "แผนผัง", href: "/families/family-1/tree" },
      { id: "lifeBooks", label: "Life Book", href: "/families/family-1/life-books" },
      { id: "boards", label: "บอร์ด", href: "/families/family-1/boards" },
      { id: "stories", label: "ความทรงจำ", href: "/families/family-1/memories" },
    ]);
  });

  it("keeps only home when no family context is present", () => {
    expect(buildHomeOnlyNavItems()).toEqual([{ id: "home", label: "หน้าหลัก", href: "/" }]);
  });
});
