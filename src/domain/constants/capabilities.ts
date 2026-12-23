export const CAPABILITIES = [
  "graph.manage",
  "tree.root.manage",
  "group.manage",
  "board.manage_all",
  "quota.manage",
  "export.family",
  "audit.read",
] as const;

export type CapabilityName = (typeof CAPABILITIES)[number];

export const CAPABILITY_SCOPES = {
  "graph.manage": ["family"],
  "tree.root.manage": ["family", "group"],
  "group.manage": ["family", "group"],
  "board.manage_all": ["family"],
  "quota.manage": ["family"],
  "export.family": ["family"],
  "audit.read": ["family"],
} as const satisfies Record<CapabilityName, readonly ("family" | "group")[]>;

export type CapabilityScopeName = "family" | "group";
export type OverrideEffectName = "allow" | "deny";

export const FAMILY_ROLE_CAPABILITY_PRESETS = {
  family_owner: CAPABILITIES,
  family_editor: ["graph.manage"],
  family_viewer: [],
} as const satisfies Record<
  "family_owner" | "family_editor" | "family_viewer",
  readonly CapabilityName[]
>;

export const GROUP_ROLE_CAPABILITY_PRESETS = {
  group_owner: ["group.manage", "tree.root.manage"],
  group_editor: [],
  group_viewer: [],
} as const satisfies Record<
  "group_owner" | "group_editor" | "group_viewer",
  readonly CapabilityName[]
>;
