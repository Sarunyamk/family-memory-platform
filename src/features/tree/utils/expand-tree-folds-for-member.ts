import type { FamilyTreeData } from "../types";
import { buildFoldGraph } from "./compute-tree-fold-view";

/**
 * Expands only the collapsed branches needed to make `memberId` visible
 * (including when the member is a partner of a lineage member), then returns
 * the new collapsed-key list. Other folded branches stay untouched.
 */
export function expandTreeFoldsForMember(params: {
  tree: FamilyTreeData;
  collapsedKeys: readonly string[];
  memberId: string;
}): string[] {
  const { tree, collapsedKeys, memberId } = params;
  if (collapsedKeys.length === 0) return [...collapsedKeys];
  const graph = buildFoldGraph(tree);
  const targetExists = tree.members.some((member) => member.memberId === memberId);
  if (!targetExists) return [...collapsedKeys];

  const partnersOfTarget = new Set(graph.partnerIdsByMember.get(memberId) ?? []);
  const visited = new Set<string>(graph.roots);
  const queue: Array<{ memberId: string; pathKeys: string[] }> = graph.roots.map((rootId) => ({
    memberId: rootId,
    pathKeys: [],
  }));
  let index = 0;

  while (index < queue.length) {
    const item = queue[index];
    index += 1;
    if (!item) continue;
    if (item.memberId === memberId || partnersOfTarget.has(item.memberId)) {
      const requiredKeys = new Set(item.pathKeys);
      return collapsedKeys.filter((key) => !requiredKeys.has(key));
    }
    for (const childId of graph.childrenByParent.get(item.memberId) ?? []) {
      if (visited.has(childId)) continue;
      visited.add(childId);
      const groupKey = graph.groupKeyByChild.get(childId);
      queue.push({
        memberId: childId,
        pathKeys: groupKey ? [...item.pathKeys, groupKey] : item.pathKeys,
      });
    }
  }

  return [...collapsedKeys];
}
