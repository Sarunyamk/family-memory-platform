import { describe, expect, it } from "vitest";
import { ownerInvitationFormSchema } from "./owner-invitation-form-schema";

describe("ownerInvitationFormSchema", () => {
  it("accepts a trimmed valid username with at least one invitable role", () => {
    expect(
      ownerInvitationFormSchema.safeParse({
        username: "  somchai_1 ",
        roles: ["family_viewer", "family_editor"],
      }).success,
    ).toBe(true);
  });

  it("rejects invalid usernames and empty roles", () => {
    expect(
      ownerInvitationFormSchema.safeParse({ username: "ab", roles: ["family_viewer"] }).success,
    ).toBe(false);
    expect(
      ownerInvitationFormSchema.safeParse({ username: "ชื่อไทย", roles: ["family_viewer"] }).success,
    ).toBe(false);
    expect(ownerInvitationFormSchema.safeParse({ username: "somchai", roles: [] }).success).toBe(
      false,
    );
  });
});
