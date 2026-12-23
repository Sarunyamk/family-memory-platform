export const FAMILY_ROLES = ["family_owner", "family_editor", "family_viewer"] as const;
export const INVITABLE_FAMILY_ROLES = ["family_editor", "family_viewer"] as const;
export const GROUP_ROLES = ["group_owner", "group_editor", "group_viewer"] as const;
export const ASSIGNABLE_GROUP_ROLES = ["group_editor", "group_viewer"] as const;

export type FamilyRoleName = (typeof FAMILY_ROLES)[number];
export type InvitableFamilyRole = (typeof INVITABLE_FAMILY_ROLES)[number];
export type GroupRoleName = (typeof GROUP_ROLES)[number];
export type AssignableGroupRole = (typeof ASSIGNABLE_GROUP_ROLES)[number];

export const FAMILY_ROLE_LABELS_TH: Record<FamilyRoleName, string> = {
  family_owner: "เจ้าของครอบครัว",
  family_editor: "ผู้แก้ไข",
  family_viewer: "ผู้ชม",
};

export const GROUP_ROLE_LABELS_TH: Record<GroupRoleName, string> = {
  group_owner: "เจ้าของกลุ่ม",
  group_editor: "ผู้แก้ไขกลุ่ม",
  group_viewer: "ผู้ชมกลุ่ม",
};
