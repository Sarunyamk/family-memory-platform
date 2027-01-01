import { describe, expect, it } from "vitest";
import { resolveFamilyPrivacyRole } from "./privacy-request-family";

describe("family privacy request helpers", () => {
  it("resolves allowed family helper roles with owner priority", () => {
    expect(resolveFamilyPrivacyRole(["family_owner"])).toBe("family_owner");
    expect(resolveFamilyPrivacyRole(["family_editor"])).toBe("family_editor");
    expect(resolveFamilyPrivacyRole(["family_editor", "family_owner"])).toBe("family_owner");
  });

  it("rejects viewer and unrelated roles as family privacy helpers", () => {
    expect(resolveFamilyPrivacyRole(["family_viewer"])).toBeNull();
    expect(resolveFamilyPrivacyRole([])).toBeNull();
    expect(resolveFamilyPrivacyRole(["group_editor"])).toBeNull();
  });
});
