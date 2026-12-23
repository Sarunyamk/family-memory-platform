import { describe, expect, it } from "vitest";
import { updatePlatformRoleInputSchema, updateUserStatusInputSchema } from "./admin-user";
import {
  deleteCapabilityOverrideInputSchema,
  setCapabilityOverrideInputSchema,
} from "./capability-override";
import { issueCreationGrantInputSchema } from "./creation-grant";
import {
  createFamilyInputSchema,
  removeMembershipInputSchema,
  updateFamilyInputSchema,
  updateMembershipRolesInputSchema,
} from "./family";
import {
  addGroupMembershipInputSchema,
  assignGroupOwnerInputSchema,
  createGroupInputSchema,
  updateGroupInputSchema,
  updateGroupMembershipInputSchema,
} from "./group";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("family/group/capability schemas", () => {
  it("validates family settings and changes", () => {
    expect(createFamilyInputSchema.safeParse({ name: " บ้านเรา " }).success).toBe(true);
    expect(createFamilyInputSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(
      createFamilyInputSchema.safeParse({ name: "บ้านเรา", timezone: "Asia/Bangkok" }).success,
    ).toBe(true);
    expect(
      createFamilyInputSchema.safeParse({ name: "บ้านเรา", timezone: "Mars/Olympus" }).success,
    ).toBe(false);
    expect(
      createFamilyInputSchema.safeParse({ name: "บ้านเรา", canCreateFamily: true }).success,
    ).toBe(false);
    expect(
      updateFamilyInputSchema.safeParse({ timezone: "Asia/Bangkok", expectedRevision: 1 }).success,
    ).toBe(true);
    expect(updateFamilyInputSchema.safeParse({ expectedRevision: 1 }).success).toBe(false);
  });

  it("validates membership roles and owner mutations", () => {
    expect(
      updateMembershipRolesInputSchema.safeParse({
        roles: ["family_editor"],
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      updateMembershipRolesInputSchema.safeParse({
        roles: ["family_owner"],
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      updateMembershipRolesInputSchema.safeParse({
        roles: ["family_editor", "family_editor"],
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      updateMembershipRolesInputSchema.safeParse({ roles: [], expectedAuthorizationRevision: 1 })
        .success,
    ).toBe(true);
    expect(
      removeMembershipInputSchema.safeParse({ expectedAuthorizationRevision: 1, confirm: true })
        .success,
    ).toBe(true);
  });

  it("validates group schemas", () => {
    expect(createGroupInputSchema.safeParse({ name: "รุ่นลูก" }).success).toBe(true);
    expect(createGroupInputSchema.safeParse({ name: "รุ่นลูก", ownerUserId: UUID }).success).toBe(
      true,
    );
    expect(updateGroupInputSchema.safeParse({ expectedGroupRevision: 1 }).success).toBe(false);
    expect(
      updateGroupInputSchema.safeParse({ description: null, expectedGroupRevision: 1 }).success,
    ).toBe(true);
    expect(
      addGroupMembershipInputSchema.safeParse({ userId: UUID, roles: ["group_editor"] }).success,
    ).toBe(true);
    expect(
      addGroupMembershipInputSchema.safeParse({ userId: UUID, roles: ["group_owner"] }).success,
    ).toBe(false);
    expect(
      updateGroupMembershipInputSchema.safeParse({ roles: [], expectedGroupRevision: 1 }).success,
    ).toBe(true);
    expect(
      assignGroupOwnerInputSchema.safeParse({ userId: UUID, expectedGroupRevision: 1 }).success,
    ).toBe(true);
  });

  it("enforces capability override catalog scopes", () => {
    expect(
      setCapabilityOverrideInputSchema.safeParse({
        capability: "graph.manage",
        scope: "family",
        effect: "deny",
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      setCapabilityOverrideInputSchema.safeParse({
        capability: "tree.root.manage",
        scope: "group",
        groupId: UUID,
        effect: "allow",
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      setCapabilityOverrideInputSchema.safeParse({
        capability: "graph.manage",
        scope: "group",
        groupId: UUID,
        effect: "allow",
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      setCapabilityOverrideInputSchema.safeParse({
        capability: "tree.root.manage",
        scope: "group",
        effect: "allow",
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      setCapabilityOverrideInputSchema.safeParse({
        capability: "tree.root.manage",
        scope: "family",
        groupId: UUID,
        effect: "allow",
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      setCapabilityOverrideInputSchema.safeParse({
        capability: "content.edit",
        scope: "family",
        effect: "allow",
        expectedAuthorizationRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      deleteCapabilityOverrideInputSchema.safeParse({
        expectedAuthorizationRevision: 2,
        reason: "no longer needed",
      }).success,
    ).toBe(true);
  });

  it("validates creation grant and admin payloads", () => {
    expect(issueCreationGrantInputSchema.safeParse({ username: "grandma.one" }).success).toBe(true);
    expect(issueCreationGrantInputSchema.safeParse({ userId: UUID }).success).toBe(true);
    expect(issueCreationGrantInputSchema.safeParse({}).success).toBe(false);
    expect(
      issueCreationGrantInputSchema.safeParse({ username: "grandma.one", userId: UUID }).success,
    ).toBe(false);
    expect(updateUserStatusInputSchema.safeParse({ status: "inactive" }).success).toBe(true);
    expect(updateUserStatusInputSchema.safeParse({ status: "suspended" }).success).toBe(false);
    expect(
      updatePlatformRoleInputSchema.safeParse({
        role: "platform_super_admin",
        expectedRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      updatePlatformRoleInputSchema.safeParse({ role: null, expectedRevision: 1 }).success,
    ).toBe(true);
  });
});
