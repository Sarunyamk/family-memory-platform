import { describe, expect, it } from "vitest";
import { canManageFamilySettings } from "./can-manage-family-settings";

describe("canManageFamilySettings", () => {
  it("allows family owners and platform super admins", () => {
    expect(canManageFamilySettings({ roles: ["family_owner"], platformRole: "member" })).toBe(true);
    expect(canManageFamilySettings({ roles: [], platformRole: "platform_super_admin" })).toBe(true);
  });

  it("denies editors, viewers, and other roles", () => {
    expect(canManageFamilySettings({ roles: ["family_editor"], platformRole: null })).toBe(false);
    expect(canManageFamilySettings({ roles: ["family_viewer"], platformRole: "member" })).toBe(
      false,
    );
    expect(canManageFamilySettings({ roles: [], platformRole: null })).toBe(false);
  });
});
