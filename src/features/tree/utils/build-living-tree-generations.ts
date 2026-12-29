import { TREE_CONTENT } from "../constants/tree-content";
import type { FamilyTreeData, TreeLivingGenerationModel } from "../types";

/**
 * Computes deterministic generation guide rows for the Living Tree layer.
 * Branch/leaf/heart geometry now lives on relationship edges so the visible
 * connections and their arrival/highlight motion stay a single source.
 */
export function buildLivingTreeGenerations(tree: FamilyTreeData): TreeLivingGenerationModel {
  const layout = tree.summary.layout;
  const cardWidth = layout.cardWidth || 156;
  const cardHeight = layout.cardHeight || 204;
  const width = Math.max(layout.width, 1);
  const height = Math.max(layout.height, 1);
  const generations: TreeLivingGenerationModel["generations"] = [];
  const generationValues = [
    ...new Set(tree.members.map((member) => member.effectiveGeneration)),
  ].sort((first, second) => first - second);
  generationValues.forEach((generation, rowIndex) => {
    const rowMembers = tree.members.filter((member) => member.effectiveGeneration === generation);
    if (rowMembers.length === 0) return;
    const centers = rowMembers.map((member) => ({
      x: member.position.x + cardWidth / 2,
      y: member.position.y + cardHeight / 2,
    }));
    const y = centers.reduce((sum, point) => sum + point.y, 0) / centers.length;
    generations.push({
      rowIndex,
      generation,
      numberLabel: String(rowIndex + 1).padStart(2, "0"),
      label: `${TREE_CONTENT.livingGenerationPrefix} ${generation}`,
      y,
      minY: Math.min(...rowMembers.map((member) => member.position.y)),
      maxY: Math.max(...rowMembers.map((member) => member.position.y + cardHeight)),
      count: rowMembers.length,
    });
  });
  return { width, height, generations };
}
