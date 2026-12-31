import { describe, expect, it } from "vitest";
import { resolvePrimaryFamilyRole } from "./resolve-primary-family-role";

describe("resolvePrimaryFamilyRole", () => {
  it("maps editor members to family_editor even when viewer is also present", () => {
    expect(resolvePrimaryFamilyRole(["family_editor"])).toBe("family_editor");
    expect(resolvePrimaryFamilyRole(["family_viewer", "family_editor"])).toBe("family_editor");
  });

  it("defaults to family_viewer when no editor role is present", () => {
    expect(resolvePrimaryFamilyRole(["family_viewer"])).toBe("family_viewer");
    expect(resolvePrimaryFamilyRole([])).toBe("family_viewer");
  });
});
