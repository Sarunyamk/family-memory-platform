export const MEMBER_LIFE_STATUSES = ["living", "deceased", "unknown"] as const;
export type MemberLifeStatus = (typeof MEMBER_LIFE_STATUSES)[number];

export const PROFILE_HELPER_STATUSES = ["active", "suspended"] as const;
export type ProfileHelperStatus = (typeof PROFILE_HELPER_STATUSES)[number];

export const MEMBER_YEAR_BOUNDS = {
  min: 1,
  max: 9999,
} as const;

export const MEMBER_PROFILE_LIMITS = {
  nicknameMaxLength: 80,
  aliasMaxLength: 120,
  occupationMaxLength: 120,
  hobbiesMaxLength: 300,
  catchphraseMaxLength: 200,
  likesMaxLength: 300,
  dislikesMaxLength: 300,
  bioMaxLength: 1000,
  roleLabelMaxLength: 60,
  helperConfirmMax: 100,
} as const;

export const MEMBER_RESTORE_WINDOW_DAYS = 30;

export const MEMBER_GENERATION_LIMITS = {
  minOverride: 1,
  maxOverride: 1_000_000,
} as const;

export const MEMBER_AUDIT_ACTIONS = {
  memberCreate: "member_create",
  profileUpdate: "profile_update",
  profileAccessChange: "profile_access_change",
  memberDelete: "member_delete",
  relationshipChange: "relationship_change",
  siblingOrderChange: "sibling_order_change",
  generationOverride: "generation_override",
  treeRootChange: "tree_root_change",
  blindRestore: "blind_restore",
  blindRestoreDenied: "blind_restore_denied",
} as const;

export const MEMBER_IMAGE_KINDS = ["portrait", "cardImage"] as const;
export type MemberImageKind = (typeof MEMBER_IMAGE_KINDS)[number];

export const MEMBER_RELATIVE_KINDS = ["parents", "partners", "children", "siblings"] as const;
export type MemberRelativeKind = (typeof MEMBER_RELATIVE_KINDS)[number];

export const MEMBER_IMAGE_PURPOSE_BY_KIND = {
  portrait: "profile_portrait",
  cardImage: "profile_card_image",
} as const;

export const MEMBER_IMAGE_REFERENCE_BY_KIND = {
  portrait: { ownerType: "member_portrait", slotKey: "portrait" },
  cardImage: { ownerType: "member_card_image", slotKey: "card_image" },
} as const;
