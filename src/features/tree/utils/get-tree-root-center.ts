import type { FamilyTreeData } from "../types";

/**
 * Returns the visual center of the root person or root couple so initial
 * mobile views and "go to root" frame the configured starting point.
 */
export function getTreeRootCenter(tree: FamilyTreeData): { x: number; y: number } | null {
  const rootMembers = tree.context.rootMemberIds.flatMap((memberId) => {
    const member = tree.members.find((item) => item.memberId === memberId);
    return member ? [member] : [];
  });
  const targets = rootMembers.length > 0 ? rootMembers : tree.members.slice(0, 1);
  if (targets.length === 0) return null;

  const { cardWidth, cardHeight } = tree.summary.layout;
  const minX = Math.min(...targets.map((member) => member.position.x));
  const maxX = Math.max(...targets.map((member) => member.position.x));
  const minY = Math.min(...targets.map((member) => member.position.y));
  const maxY = Math.max(...targets.map((member) => member.position.y));
  return {
    x: (minX + maxX + cardWidth) / 2,
    y: (minY + maxY + cardHeight) / 2,
  };
}
