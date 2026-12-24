import { describe, expect, it } from "vitest";
import { buildFamilyNavItems, buildHomeOnlyNavItems } from "./build-family-nav-items";

describe("buildFamilyNavItems", () => {
  it("links home and the current family member directory", () => {
    expect(buildFamilyNavItems("family-1")).toEqual([
      { id: "home", label: "หน้าหลัก", href: "/" },
      { id: "members", label: "สมาชิก", href: "/families/family-1/members" },
    ]);
  });

  it("keeps only home when no family context is present", () => {
    expect(buildHomeOnlyNavItems()).toEqual([{ id: "home", label: "หน้าหลัก", href: "/" }]);
  });
});
