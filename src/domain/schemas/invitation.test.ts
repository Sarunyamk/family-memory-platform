import { describe, expect, it } from "vitest";
import { usernameSchema } from "./account";
import {
  inspectInvitationInputSchema,
  invitationRolesSchema,
  issueAdminInvitationInputSchema,
  issueOwnerInvitationInputSchema,
  redeemInvitationInputSchema,
} from "./invitation";

const UUID_1 = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";

describe("invitation schemas", () => {
  it("allows only non-empty unique invitable roles and excludes family_owner", () => {
    expect(invitationRolesSchema.safeParse(["family_editor"]).success).toBe(true);
    expect(invitationRolesSchema.safeParse(["family_editor", "family_viewer"]).success).toBe(true);
    expect(invitationRolesSchema.safeParse([]).success).toBe(false);
    expect(invitationRolesSchema.safeParse(["family_editor", "family_editor"]).success).toBe(false);
    expect(invitationRolesSchema.safeParse(["family_owner"]).success).toBe(false);
  });

  it("validates admin and owner invitation payloads strictly", () => {
    expect(
      issueAdminInvitationInputSchema.safeParse({
        familyId: UUID_1,
        memberId: UUID_2,
        roles: ["family_editor"],
      }).success,
    ).toBe(true);
    expect(
      issueAdminInvitationInputSchema.safeParse({
        familyId: UUID_1,
        roles: ["family_viewer"],
        targetUserId: UUID_2,
      }).success,
    ).toBe(false);
    expect(
      issueAdminInvitationInputSchema.safeParse({
        familyId: "not-a-uuid",
        roles: ["family_viewer"],
      }).success,
    ).toBe(false);

    expect(
      issueOwnerInvitationInputSchema.safeParse({
        username: "grandma.one",
        roles: ["family_viewer"],
      }).success,
    ).toBe(true);
    expect(
      issueOwnerInvitationInputSchema.safeParse({ username: "a", roles: ["family_viewer"] })
        .success,
    ).toBe(false);
    expect(
      issueOwnerInvitationInputSchema.safeParse({
        username: "grandma one",
        roles: ["family_viewer"],
      }).success,
    ).toBe(false);
    expect(
      issueOwnerInvitationInputSchema.safeParse({
        username: "grandma.one",
        roles: ["family_owner"],
      }).success,
    ).toBe(false);
  });

  it("validates public inspect/redeem credentials and optional passphrase", () => {
    const token = "A".repeat(43);
    expect(
      inspectInvitationInputSchema.safeParse({ token, activationCode: "012345" }).success,
    ).toBe(true);
    expect(inspectInvitationInputSchema.safeParse({ token, activationCode: "12345" }).success).toBe(
      false,
    );
    expect(
      inspectInvitationInputSchema.safeParse({ token, activationCode: "abcdef" }).success,
    ).toBe(false);
    expect(
      inspectInvitationInputSchema.safeParse({ token, activationCode: "012345", extra: true })
        .success,
    ).toBe(false);
    expect(
      redeemInvitationInputSchema.safeParse({
        token,
        activationCode: "012345",
        accept: true,
        newPassphrase: "รหัสผ่านใหม่ที่ยาวพอสำหรับทดสอบ",
      }).success,
    ).toBe(true);
    expect(
      redeemInvitationInputSchema.safeParse({
        token,
        activationCode: "012345",
        accept: "true",
      }).success,
    ).toBe(false);
  });

  it("validates usernames at the shared boundaries", () => {
    expect(usernameSchema.safeParse("abc").success).toBe(true);
    expect(usernameSchema.safeParse("Grandma_One.2").success).toBe(true);
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("a".repeat(31)).success).toBe(false);
    expect(usernameSchema.safeParse("ชื่อไทย").success).toBe(false);
    expect(usernameSchema.safeParse("has space").success).toBe(false);
  });
});
