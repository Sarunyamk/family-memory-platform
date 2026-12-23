import { describe, expect, it } from "vitest";
import { CAPABILITIES } from "@/domain/constants/capabilities";
import {
  evaluateEffectiveCapabilities,
  isCapabilityAllowedForScope,
} from "./evaluate-effective-capabilities";

describe("effective capability evaluation", () => {
  it("applies role presets: owner all, editor graph.manage, viewer none", () => {
    const owner = evaluateEffectiveCapabilities({ familyRoles: ["family_owner"], overrides: [] });
    expect(Object.values(owner).every(Boolean)).toBe(true);
    expect(Object.keys(owner)).toEqual([...CAPABILITIES]);

    const editor = evaluateEffectiveCapabilities({ familyRoles: ["family_editor"], overrides: [] });
    expect(editor["graph.manage"]).toBe(true);
    expect(editor["board.manage_all"]).toBe(false);
    expect(editor["group.manage"]).toBe(false);

    const viewer = evaluateEffectiveCapabilities({ familyRoles: ["family_viewer"], overrides: [] });
    expect(Object.values(viewer).every((value) => value === false)).toBe(true);
  });

  it("gives group_owner group.manage and tree.root.manage only in their group", () => {
    const inGroup = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_owner"] }],
      overrides: [],
      groupId: "group-a",
    });
    expect(inGroup["group.manage"]).toBe(true);
    expect(inGroup["tree.root.manage"]).toBe(true);
    expect(inGroup["graph.manage"]).toBe(false);

    const otherGroup = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_owner"] }],
      overrides: [],
      groupId: "group-b",
    });
    expect(otherGroup["group.manage"]).toBe(false);

    const groupEditor = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_editor"] }],
      overrides: [],
      groupId: "group-a",
    });
    expect(groupEditor["group.manage"]).toBe(false);
    expect(groupEditor["tree.root.manage"]).toBe(false);
  });

  it("inherits family allow into groups and lets group-scope allow enable only that group", () => {
    const familyAllow = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_viewer"] }],
      overrides: [
        { capability: "tree.root.manage", scope: "family", groupId: null, effect: "allow" },
        { capability: "group.manage", scope: "group", groupId: "group-a", effect: "allow" },
      ],
      groupId: "group-a",
    });
    expect(familyAllow["tree.root.manage"]).toBe(true);
    expect(familyAllow["group.manage"]).toBe(true);

    const groupAllowOnly = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_viewer"] }],
      overrides: [
        { capability: "group.manage", scope: "group", groupId: "group-a", effect: "allow" },
      ],
      groupId: "group-b",
    });
    expect(groupAllowOnly["group.manage"]).toBe(false);
  });

  it("ignores group overrides when the user is not a member of that group", () => {
    const result = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [],
      overrides: [
        { capability: "group.manage", scope: "group", groupId: "group-a", effect: "allow" },
      ],
      groupId: "group-a",
    });
    expect(result["group.manage"]).toBe(false);
  });

  it("lets explicit deny override role presets and group allow, scoped correctly", () => {
    const deniedEditor = evaluateEffectiveCapabilities({
      familyRoles: ["family_editor"],
      overrides: [{ capability: "graph.manage", scope: "family", groupId: null, effect: "deny" }],
    });
    expect(deniedEditor["graph.manage"]).toBe(false);
    // Deny of one capability does not affect others or role-only actions.
    expect(deniedEditor["tree.root.manage"]).toBe(false);
    expect(deniedEditor["group.manage"]).toBe(false);

    const ownerDeniedOne = evaluateEffectiveCapabilities({
      familyRoles: ["family_owner"],
      overrides: [
        { capability: "board.manage_all", scope: "family", groupId: null, effect: "deny" },
      ],
    });
    expect(ownerDeniedOne["board.manage_all"]).toBe(false);
    expect(ownerDeniedOne["graph.manage"]).toBe(true);
    expect(ownerDeniedOne["quota.manage"]).toBe(true);

    const familyDenyBeatsGroupAllow = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_viewer"] }],
      overrides: [
        { capability: "tree.root.manage", scope: "family", groupId: null, effect: "deny" },
        { capability: "tree.root.manage", scope: "group", groupId: "group-a", effect: "allow" },
      ],
      groupId: "group-a",
    });
    expect(familyDenyBeatsGroupAllow["tree.root.manage"]).toBe(false);

    const groupDenyOnlyAffectsThatGroup = evaluateEffectiveCapabilities({
      familyRoles: ["family_viewer"],
      groupMemberships: [{ groupId: "group-a", roles: ["group_owner"] }],
      overrides: [
        { capability: "group.manage", scope: "group", groupId: "group-a", effect: "deny" },
      ],
      groupId: "group-a",
    });
    expect(groupDenyOnlyAffectsThatGroup["group.manage"]).toBe(false);
    expect(groupDenyOnlyAffectsThatGroup["tree.root.manage"]).toBe(true);
  });

  it("treats no family membership as no capabilities and validates catalog scopes", () => {
    const noMembership = evaluateEffectiveCapabilities({
      familyRoles: [],
      overrides: [{ capability: "graph.manage", scope: "family", groupId: null, effect: "allow" }],
    });
    expect(Object.values(noMembership).every((value) => value === false)).toBe(true);

    expect(isCapabilityAllowedForScope("graph.manage", "family")).toBe(true);
    expect(isCapabilityAllowedForScope("graph.manage", "group")).toBe(false);
    expect(isCapabilityAllowedForScope("tree.root.manage", "group")).toBe(true);
    expect(isCapabilityAllowedForScope("group.manage", "group")).toBe(true);
    expect(isCapabilityAllowedForScope("audit.read", "group")).toBe(false);
    expect(CAPABILITIES).toHaveLength(7);
    expect(CAPABILITIES).not.toContain("content.edit");
    expect(CAPABILITIES).not.toContain("blind.restore");
  });
});
