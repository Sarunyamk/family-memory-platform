import { MarkerType } from "@xyflow/react";
import { TREE_EDGE_DASH } from "../constants/tree-display";
import type { RelationshipSubtype } from "@/domain/constants/relationships";
import type {
  FamilyTreeData,
  TreeFlowEdge,
  TreeFlowNode,
  TreeMemberNodeData,
  TreeMemberView,
  TreeRelationshipEdgeData,
  TreeRelationshipView,
} from "../types";
import { buildTreeMemberCardDisplay } from "./build-tree-member-card-view";

const TREE_EDGE_COLOR = "var(--or-gold)";
const PARTNER_LINE_Y_RATIO = 0.5;
const ARROW_OFFSET = 4;
const MIXED_SUBTYPE_GAP = 5;
const MIN_BUS_DROP = 18;
const MAX_BUS_DROP = 36;
const BUS_DROP_RATIO = 0.35;

function formatCoord(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function collectRelationshipIds(relationships: readonly TreeRelationshipView[]): string[] {
  const ids: string[] = [];
  for (const relationship of relationships) {
    if (!ids.includes(relationship.relationshipId)) ids.push(relationship.relationshipId);
  }
  return ids;
}

function buildNodeAriaLabel(data: TreeMemberNodeData): string {
  const aliasPart = data.alias ? ` ฉายา ${data.alias}` : "";
  const rootPart = data.isRoot ? " จุดเริ่มต้นผัง" : "";
  const selectedPart = data.isSelected ? " เลือกอยู่" : "";
  const foldPart =
    data.foldBadgeCount && data.foldBadgeCount > 0
      ? ` พับกิ่งลูกหลาน ซ่อน ${data.foldBadgeCount} คน`
      : "";
  return `${data.nickname}${aliasPart} ${data.birthYearLabel} ${data.lifeStatusLabel} ${data.generationLabel}${rootPart}${selectedPart}${foldPart}`;
}

function uniqueSubtypes(relationships: readonly TreeRelationshipView[]): RelationshipSubtype[] {
  const seen = new Set<RelationshipSubtype>();
  const subtypes: RelationshipSubtype[] = [];
  for (const relationship of relationships) {
    if (seen.has(relationship.subtype)) continue;
    seen.add(relationship.subtype);
    subtypes.push(relationship.subtype);
  }
  return subtypes;
}

function buildBranchSegments(params: {
  centerX: number;
  busY: number;
  endY: number;
  subtypes: readonly RelationshipSubtype[];
}): Array<{ path: string; dash?: string }> {
  const { centerX, busY, endY, subtypes } = params;
  if (subtypes.length <= 1) {
    const subtype = subtypes[0] ?? "unknown";
    return [
      {
        path: `M ${formatCoord(centerX)} ${formatCoord(busY)} V ${formatCoord(endY)}`,
        dash: TREE_EDGE_DASH[subtype],
      },
    ];
  }
  return subtypes.map((subtype, index) => {
    const offset = (index - (subtypes.length - 1) / 2) * MIXED_SUBTYPE_GAP;
    return {
      path: `M ${formatCoord(centerX + offset)} ${formatCoord(busY)} V ${formatCoord(endY)}`,
      dash: TREE_EDGE_DASH[subtype],
    };
  });
}

/**
 * Maps the server tree snapshot (shared positions + active relationships) to
 * controlled React Flow nodes/edges. No card positions are recomputed here.
 *
 * Edge routing follows the family-tree sketch:
 * - partners connect with a horizontal line between their cards;
 * - children branch from the midpoint of that partner line (or from a single
 *   parent's bottom edge) down a shared trunk to a sibling bus;
 * - each child gets a vertical arrow branch, with subtype dash patterns;
 * - no text labels are rendered on the canvas (the legend/detail panel carry
 *   the Thai labels and relationship explanations).
 */
export function buildTreeFlowModel(params: {
  tree: FamilyTreeData;
  selectedMemberId: string | null;
  foldBadgeByMemberId?: Readonly<Record<string, number>>;
}): { nodes: TreeFlowNode[]; edges: TreeFlowEdge[] } {
  const { tree, selectedMemberId, foldBadgeByMemberId = {} } = params;
  const { layout } = tree.summary;
  const cardWidth = layout.cardWidth;
  const cardHeight = layout.cardHeight;
  const memberById = new Map(tree.members.map((member) => [member.memberId, member]));

  const nodes: TreeFlowNode[] = tree.members.map((member, entranceIndex) => {
    const display = buildTreeMemberCardDisplay(member, {
      rootMemberIds: tree.context.rootMemberIds,
      selectedMemberId,
    });
    const data: TreeMemberNodeData = {
      memberId: display.memberId,
      familyId: tree.familyId,
      nickname: display.nickname,
      initial: display.initial,
      alias: display.alias,
      birthYearLabel: display.birthYearLabel,
      lifeYearsLabel: display.lifeYearsLabel,
      isDeceased: display.isDeceased,
      generationNumeral: display.generationNumeral,
      portraitVariant: display.portraitVariant,
      imageMediaId: display.imageMediaId,
      lifeStatusLabel: display.lifeStatusLabel,
      lifeStatusTone: display.lifeStatusTone,
      generationLabel: display.generationLabel,
      generationTone: display.generationTone,
      isRoot: display.isRoot,
      isSelected: display.isSelected,
      entranceIndex,
      foldBadgeCount: foldBadgeByMemberId[member.memberId] ?? null,
    };
    return {
      id: member.memberId,
      type: "member",
      position: { x: member.position.x, y: member.position.y },
      data,
      style: { width: cardWidth, height: cardHeight },
      draggable: false,
      connectable: false,
      selectable: false,
      focusable: true,
      ariaLabel: buildNodeAriaLabel(data),
    };
  });

  const edges: TreeFlowEdge[] = [];
  const centerX = (member: TreeMemberView): number => member.position.x + cardWidth / 2;
  const bottomY = (member: TreeMemberView): number => member.position.y + cardHeight;
  const partnerLineY = (member: TreeMemberView): number =>
    member.position.y + cardHeight * PARTNER_LINE_Y_RATIO;

  const arrowMarker = {
    type: MarkerType.ArrowClosed,
    width: 16,
    height: 16,
    color: TREE_EDGE_COLOR,
  };

  const partnerPairs = new Set<string>();
  for (const relationship of tree.relationships) {
    if (relationship.kind !== "partner") continue;
    const from = memberById.get(relationship.fromMemberId);
    const to = memberById.get(relationship.toMemberId);
    if (!from || !to) continue;
    const [left, right] = from.position.x <= to.position.x ? [from, to] : [to, from];
    const leftEdge = left.position.x + cardWidth;
    const rightEdge = right.position.x;
    const leftY = partnerLineY(left);
    const rightY = partnerLineY(right);
    const sameRow = Math.abs(leftY - rightY) < 1;
    const path = sameRow
      ? `M ${formatCoord(leftEdge)} ${formatCoord(leftY)} H ${formatCoord(rightEdge)}`
      : `M ${formatCoord(leftEdge)} ${formatCoord(leftY)} H ${formatCoord((leftEdge + rightEdge) / 2)} V ${formatCoord(rightY)} H ${formatCoord(rightEdge)}`;
    const data: TreeRelationshipEdgeData = {
      tone: "partner",
      segments: [{ path, dash: TREE_EDGE_DASH[relationship.subtype] }],
      relationshipIds: [relationship.relationshipId],
      ...(selectedMemberId
        ? {
            highlighted:
              selectedMemberId === relationship.fromMemberId ||
              selectedMemberId === relationship.toMemberId,
            dimmed:
              selectedMemberId !== relationship.fromMemberId &&
              selectedMemberId !== relationship.toMemberId,
          }
        : {}),
    };
    partnerPairs.add([left.memberId, right.memberId].sort().join("|"));
    edges.push({
      id: relationship.relationshipId,
      type: "relationship",
      source: left.memberId,
      target: right.memberId,
      sourceHandle: "right",
      targetHandle: "left",
      data,
      selectable: false,
      focusable: false,
    });
  }

  type ChildGroupEntry = {
    child: TreeMemberView;
    relationships: TreeRelationshipView[];
  };
  const groupsByParentKey = new Map<string, { parentIds: string[]; children: ChildGroupEntry[] }>();
  // Build per-child parent edges, then group children by exact parent set.
  const parentRelationshipsByChild = new Map<string, TreeRelationshipView[]>();
  for (const relationship of tree.relationships) {
    if (relationship.kind !== "parent_child") continue;
    if (!memberById.has(relationship.fromMemberId) || !memberById.has(relationship.toMemberId)) {
      continue;
    }
    const list = parentRelationshipsByChild.get(relationship.toMemberId) ?? [];
    list.push(relationship);
    parentRelationshipsByChild.set(relationship.toMemberId, list);
  }

  for (const [childId, relationships] of parentRelationshipsByChild) {
    const child = memberById.get(childId);
    if (!child) continue;
    const parentIds = [...new Set(relationships.map((relationship) => relationship.fromMemberId))];
    const groupKey = parentIds.slice().sort().join("|");
    const group = groupsByParentKey.get(groupKey) ?? { parentIds, children: [] };
    group.children.push({ child, relationships });
    groupsByParentKey.set(groupKey, group);
  }

  for (const [groupKey, group] of groupsByParentKey) {
    const parentMembers = group.parentIds
      .map((id) => memberById.get(id))
      .filter((member): member is TreeMemberView => member !== undefined)
      .sort((a, b) => a.position.x - b.position.x);
    const parentAnchor = parentMembers[0];
    const firstChild = group.children[0];
    if (!parentAnchor || !firstChild) continue;

    let pairedPair: [TreeMemberView, TreeMemberView] | null = null;
    let partneredLeft: TreeMemberView | null = null;
    let partneredRight: TreeMemberView | null = null;
    for (let leftIndex = 0; leftIndex < parentMembers.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < parentMembers.length; rightIndex += 1) {
        const leftMember = parentMembers[leftIndex];
        const rightMember = parentMembers[rightIndex];
        if (!leftMember || !rightMember) continue;
        const pairKey = [leftMember.memberId, rightMember.memberId].sort().join("|");
        if (
          partnerPairs.has(pairKey) &&
          Math.abs(leftMember.position.y - rightMember.position.y) < 1
        ) {
          pairedPair = [leftMember, rightMember];
          partneredLeft = leftMember;
          partneredRight = rightMember;
          break;
        }
      }
      if (pairedPair) break;
    }

    const anchorX =
      partneredLeft && partneredRight
        ? (centerX(partneredLeft) + centerX(partneredRight)) / 2
        : parentMembers.length === 1 && parentAnchor
          ? centerX(parentAnchor)
          : parentMembers.reduce((sum, member) => sum + centerX(member), 0) / parentMembers.length;
    const anchorY =
      partneredLeft && partneredRight
        ? partnerLineY(partneredLeft)
        : parentMembers.reduce((max, member) => Math.max(max, bottomY(member)), 0);
    const parentIdSet = new Set(group.parentIds);
    const parentPartnerRelationships = tree.relationships.filter(
      (relationship) =>
        relationship.kind === "partner" &&
        parentIdSet.has(relationship.fromMemberId) &&
        parentIdSet.has(relationship.toMemberId),
    );
    const groupRelationshipIds = collectRelationshipIds([
      ...group.children.flatMap((entry) => entry.relationships),
      ...parentPartnerRelationships,
    ]);

    const targets = group.children
      .map((entry) => ({
        entry,
        x: centerX(entry.child),
        topY: entry.child.position.y,
        endY: entry.child.position.y - ARROW_OFFSET,
        subtypes: uniqueSubtypes(entry.relationships),
      }))
      .sort((a, b) => a.x - b.x || a.entry.child.memberId.localeCompare(b.entry.child.memberId));
    if (targets.length === 0) continue;

    const minChildTop = Math.min(...targets.map((target) => target.topY));
    const gapToChild = minChildTop - anchorY;
    const busDrop =
      gapToChild > 0
        ? Math.min(MAX_BUS_DROP, Math.max(MIN_BUS_DROP, gapToChild * BUS_DROP_RATIO))
        : 0;
    const busY = minChildTop - busDrop;
    const childXs = targets.map((target) => target.x);
    const busMinX = Math.min(anchorX, ...childXs);
    const busMaxX = Math.max(anchorX, ...childXs);
    const hasMixedSingleChild = targets.length === 1 && (targets[0]?.subtypes.length ?? 0) > 1;

    if (targets.length === 1 && !hasMixedSingleChild) {
      const target = targets[0];
      const subtype = target?.subtypes[0] ?? "unknown";
      if (target) {
        const path = `M ${formatCoord(anchorX)} ${formatCoord(anchorY)} V ${formatCoord(busY)} H ${formatCoord(target.x)} V ${formatCoord(target.endY)}`;
        const branchHighlighted =
          selectedMemberId !== null &&
          (selectedMemberId === target.entry.child.memberId ||
            group.parentIds.includes(selectedMemberId));
        const data: TreeRelationshipEdgeData = {
          tone: "parent",
          segments: [{ path, dash: TREE_EDGE_DASH[subtype] }],
          relationshipIds: groupRelationshipIds,
          ...(selectedMemberId
            ? { highlighted: branchHighlighted, dimmed: !branchHighlighted }
            : {}),
        };
        edges.push({
          id: `parent-branch:${target.entry.child.memberId}`,
          type: "relationship",
          source: parentAnchor.memberId,
          target: target.entry.child.memberId,
          sourceHandle: "bottom",
          targetHandle: "top",
          data,
          markerEnd: arrowMarker,
          selectable: false,
          focusable: false,
        });
      }
      continue;
    }

    // Shared neutral stem + sibling bus, then one styled arrow branch per child.
    const stemPath = `M ${formatCoord(anchorX)} ${formatCoord(anchorY)} V ${formatCoord(busY)} M ${formatCoord(busMinX)} ${formatCoord(busY)} H ${formatCoord(busMaxX)}`;
    const stemHighlighted = selectedMemberId !== null && group.parentIds.includes(selectedMemberId);
    edges.push({
      id: `parent-stem:${groupKey}`,
      type: "relationship",
      source: parentAnchor.memberId,
      target: firstChild.child.memberId,
      sourceHandle: "bottom",
      targetHandle: "top",
      data: {
        tone: "trunk",
        segments: [{ path: stemPath }],
        relationshipIds: groupRelationshipIds,
        ...(selectedMemberId ? { highlighted: stemHighlighted, dimmed: !stemHighlighted } : {}),
      },
      selectable: false,
      focusable: false,
    });

    for (const target of targets) {
      const segments = buildBranchSegments({
        centerX: target.x,
        busY,
        endY: target.endY,
        subtypes: target.subtypes,
      });
      const branchHighlighted =
        selectedMemberId !== null &&
        (selectedMemberId === target.entry.child.memberId ||
          group.parentIds.includes(selectedMemberId));
      edges.push({
        id: `parent-branch:${target.entry.child.memberId}`,
        type: "relationship",
        source: parentAnchor.memberId,
        target: target.entry.child.memberId,
        sourceHandle: "bottom",
        targetHandle: "top",
        data: {
          tone: "parent",
          segments,
          relationshipIds: collectRelationshipIds([
            ...target.entry.relationships,
            ...parentPartnerRelationships,
          ]),
          ...(selectedMemberId
            ? { highlighted: branchHighlighted, dimmed: !branchHighlighted }
            : {}),
        },
        markerEnd: arrowMarker,
        selectable: false,
        focusable: false,
      });
    }
  }

  return { nodes, edges };
}
