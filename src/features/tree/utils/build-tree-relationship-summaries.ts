import { TREE_RELATIONSHIP_LABELS } from "../constants/tree-display";
import type { FamilyTreeData } from "../types";

function formatRelationshipLabel(roleLabel: string | null, subtypeLabel: string): string {
  return roleLabel ? `${subtypeLabel} (${roleLabel})` : subtypeLabel;
}

/**
 * Produces readable relationship sentences for the selected member so the
 * canvas graph is never the only way to understand an edge.
 */
export function buildTreeRelationshipSummaries(tree: FamilyTreeData, memberId: string): string[] {
  const nicknameById = new Map(tree.members.map((member) => [member.memberId, member.nickname]));
  return tree.relationships.flatMap((relationship) => {
    if (relationship.fromMemberId !== memberId && relationship.toMemberId !== memberId) {
      return [];
    }
    const fromName = nicknameById.get(relationship.fromMemberId);
    const toName = nicknameById.get(relationship.toMemberId);
    if (!fromName || !toName) return [];
    const label = formatRelationshipLabel(
      relationship.roleLabel,
      TREE_RELATIONSHIP_LABELS[relationship.subtype],
    );
    return [
      relationship.kind === "parent_child"
        ? `${fromName} เป็นพ่อแม่ของ ${toName} — ${label}`
        : `${fromName} กับ ${toName} — ${label}`,
    ];
  });
}
