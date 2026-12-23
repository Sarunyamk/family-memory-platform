export const INVITABLE_FAMILY_ROLES = ["family_editor", "family_viewer"] as const;

export type InvitableFamilyRole = (typeof INVITABLE_FAMILY_ROLES)[number];

export const FAMILY_ROLE_LABELS_TH: Record<InvitableFamilyRole | "family_owner", string> = {
  family_owner: "เจ้าของครอบครัว",
  family_editor: "ผู้แก้ไข",
  family_viewer: "ผู้ชม",
};
