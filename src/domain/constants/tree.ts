export const TREE_LIMITS = {
  rootMemberMin: 1,
  rootMemberMax: 2,
  siblingOrderMaxChildren: 500,
} as const;

export const TREE_ROOT_SCOPES = ["family", "group"] as const;
export type TreeRootScope = (typeof TREE_ROOT_SCOPES)[number];

export const TREE_ROOT_SCOPE_KEY_FAMILY = "family";

export function treeRootScopeKeyForGroup(groupId: string): string {
  return `group:${groupId}`;
}
