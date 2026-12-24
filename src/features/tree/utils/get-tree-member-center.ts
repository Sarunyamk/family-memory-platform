import type { TreeLayoutInfo, TreeMemberView } from "../types";

/** Returns the center point of a server-laid-out member card in canvas units. */
export function getTreeMemberCenter(
  member: Pick<TreeMemberView, "position">,
  layout: Pick<TreeLayoutInfo, "cardWidth" | "cardHeight">,
): { x: number; y: number } {
  return {
    x: member.position.x + layout.cardWidth / 2,
    y: member.position.y + layout.cardHeight / 2,
  };
}
