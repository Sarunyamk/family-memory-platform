import { describe, expect, it } from "vitest";
import { resolveFamilySwitchHref } from "./resolve-family-switch-href";

const targetFamilyId = "11111111-1111-4111-8111-111111111111";

describe("resolveFamilySwitchHref", () => {
  it("keeps the same switchable family section when present", () => {
    expect(resolveFamilySwitchHref({ pathname: "/families/old/members", targetFamilyId })).toBe(
      `/families/${targetFamilyId}/members`,
    );
    expect(resolveFamilySwitchHref({ pathname: "/families/old/groups", targetFamilyId })).toBe(
      `/families/${targetFamilyId}/groups`,
    );
    expect(resolveFamilySwitchHref({ pathname: "/families/old/invitations", targetFamilyId })).toBe(
      `/families/${targetFamilyId}/invitations`,
    );
  });

  it("keeps the top-level section for nested paths and falls back for non-family or unknown routes", () => {
    expect(
      resolveFamilySwitchHref({
        pathname: "/families/old/groups/group-1",
        targetFamilyId,
      }),
    ).toBe(`/families/${targetFamilyId}/groups`);
    expect(
      resolveFamilySwitchHref({ pathname: "/families/old/members/member-1", targetFamilyId }),
    ).toBe(`/families/${targetFamilyId}/members`);
    expect(resolveFamilySwitchHref({ pathname: "/account", targetFamilyId })).toBe(
      `/families/${targetFamilyId}/members`,
    );
    expect(resolveFamilySwitchHref({ pathname: "/", targetFamilyId })).toBe(
      `/families/${targetFamilyId}/members`,
    );
    expect(resolveFamilySwitchHref({ pathname: "/families/old/unknown", targetFamilyId })).toBe(
      `/families/${targetFamilyId}/members`,
    );
  });
});
