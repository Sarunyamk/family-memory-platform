import type { TreeFilterOption, TreeMemberView } from "../types";
import { TREE_CONTENT } from "../constants/tree-content";
import { TREE_FILTER_ALL_VALUE } from "../constants/tree-display";

export type TreeMemberFilterInput = {
  query: string;
  generation: string;
  lifeStatus: string;
};

function memberMatchesQuery(member: TreeMemberView, normalizedQuery: string): boolean {
  if (normalizedQuery.length === 0) return true;
  const nickname = member.nickname.toLowerCase();
  const alias = (member.alias ?? "").toLowerCase();
  return nickname.includes(normalizedQuery) || alias.includes(normalizedQuery);
}

/**
 * Filters the visible branch snapshot for the list fallback and search
 * results. Members outside the branch are not included; the UI reports the
 * hidden count and links to the full member directory instead.
 */
export function filterTreeMembers(
  members: readonly TreeMemberView[],
  input: TreeMemberFilterInput,
): TreeMemberView[] {
  const normalizedQuery = input.query.trim().toLowerCase();
  return members.filter((member) => {
    if (!memberMatchesQuery(member, normalizedQuery)) return false;
    if (
      input.generation !== TREE_FILTER_ALL_VALUE &&
      String(member.effectiveGeneration) !== input.generation
    ) {
      return false;
    }
    if (input.lifeStatus !== TREE_FILTER_ALL_VALUE && member.lifeStatus !== input.lifeStatus) {
      return false;
    }
    return true;
  });
}

export function buildTreeGenerationFilterOptions(
  members: readonly TreeMemberView[],
): readonly TreeFilterOption[] {
  const generations = [...new Set(members.map((member) => member.effectiveGeneration))].sort(
    (a, b) => a - b,
  );
  return [
    { value: TREE_FILTER_ALL_VALUE, label: TREE_CONTENT.allGenerationsLabel },
    ...generations.map((generation) => ({
      value: String(generation),
      label: `${TREE_CONTENT.generationOptionPrefix}${generation}`,
    })),
  ];
}
