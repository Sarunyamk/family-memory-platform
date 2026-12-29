export const TREE_LIMITS = {
  rootMemberMin: 1,
  rootMemberMax: 2,
  siblingOrderMaxChildren: 500,
} as const;

/**
 * Deterministic shared-layout canvas units (not screen pixels). The client
 * scales/translates this shared snapshot per device without mutating positions.
 */
export const TREE_LAYOUT_METRICS = {
  cardWidth: 156,
  cardHeight: 204,
  columnGap: 56,
  rowGap: 104,
  padding: 48,
} as const;

export const TREE_ROOT_STATES = ["configured", "unset"] as const;
export type TreeRootState = (typeof TREE_ROOT_STATES)[number];

export const TREE_ROOT_SCOPES = ["family", "group"] as const;
export type TreeRootScope = (typeof TREE_ROOT_SCOPES)[number];

export const TREE_ROOT_SCOPE_KEY_FAMILY = "family";

export function treeRootScopeKeyForGroup(groupId: string): string {
  return `group:${groupId}`;
}
