import { TREE_LIVING } from "../constants/tree-living";
import type {
  FamilyTreeData,
  TreeFlowEdge,
  TreeFlowNode,
  TreeLivingLeaf,
  TreeMemberNodeData,
  TreeMemberView,
  TreeRelationshipEdgeData,
  TreeRelationshipView,
} from "../types";
import { buildTreeMemberCardDisplay } from "./build-tree-member-card-view";
import {
  allocateLivingLeafCounts,
  createLivingLeaf,
  cubicPath,
  cubicPoint,
  defaultLeafTs,
  partnerLeafTs,
  type TreeLivingCurve,
  type TreeLivingPoint,
} from "./tree-living-geometry";
import { treeLivingUnit } from "./tree-living-random";

const PARTNER_LINE_Y_RATIO = 0.5;
const BRANCH_TARGET_GAP = 4;
const COUPLE_STEM_DROP = 14;

type EdgeDraft = {
  id: string;
  source: string;
  target: string;
  sourceHandle: "right" | "bottom";
  targetHandle: "left" | "top";
  tone: TreeRelationshipEdgeData["tone"];
  curve: TreeLivingCurve;
  strokeWidth: number;
  delayMs: number;
  durationMs: number;
  relationshipIds: string[];
  highlighted?: boolean;
  dimmed?: boolean;
  arriving: boolean;
  leafTsKind: "parent" | "partner";
  minLeaves: number;
  heart?: {
    kind: "couple" | "former";
    delayMs: number;
  };
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function collectRelationshipIds(relationships: readonly TreeRelationshipView[]): string[] {
  const ids: string[] = [];
  for (const relationship of relationships) {
    if (!ids.includes(relationship.relationshipId)) ids.push(relationship.relationshipId);
  }
  return ids;
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids)];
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

function highlightState(
  selectedMemberId: string | null,
  memberIds: readonly string[],
): { highlighted?: boolean; dimmed?: boolean } {
  if (!selectedMemberId) return {};
  const highlighted = memberIds.includes(selectedMemberId);
  return { highlighted, dimmed: !highlighted };
}

function buildPartnerCurve(params: {
  leftEdgeX: number;
  leftY: number;
  rightEdgeX: number;
  rightY: number;
}): TreeLivingCurve {
  const { leftEdgeX, leftY, rightEdgeX, rightY } = params;
  const dx = rightEdgeX - leftEdgeX;
  if (Math.abs(leftY - rightY) < 1) {
    const bow = Math.min(16, Math.max(8, Math.abs(dx) * 0.16));
    return {
      p0: { x: leftEdgeX, y: leftY },
      p1: { x: leftEdgeX + dx * 0.32, y: leftY - bow },
      p2: { x: leftEdgeX + dx * 0.68, y: leftY + bow },
      p3: { x: rightEdgeX, y: rightY },
    };
  }
  return {
    p0: { x: leftEdgeX, y: leftY },
    p1: { x: leftEdgeX + dx * 0.38, y: leftY },
    p2: { x: rightEdgeX - dx * 0.38, y: rightY },
    p3: { x: rightEdgeX, y: rightY },
  };
}

function buildBranchCurve(params: {
  from: TreeLivingPoint;
  to: TreeLivingPoint;
  seed: string;
}): TreeLivingCurve {
  const { from, to, seed } = params;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const wiggle = (treeLivingUnit(seed, 5) - 0.5) * (Math.abs(dx) < 70 ? 26 : 18);
  if (dy >= 18) {
    return {
      p0: from,
      p1: { x: from.x + dx * 0.16 + wiggle * 0.6, y: from.y + dy * 0.4 },
      p2: { x: to.x - dx * 0.1 - wiggle * 0.45, y: to.y - dy * 0.38 },
      p3: to,
    };
  }
  return {
    p0: from,
    p1: { x: from.x + dx * 0.2, y: from.y - 28 - wiggle },
    p2: { x: to.x - dx * 0.2, y: to.y + 28 + wiggle },
    p3: to,
  };
}

/**
 * Maps the server tree snapshot (shared positions + active relationships) to
 * controlled React Flow nodes and organic Living Tree relationship branches.
 *
 * - partner pairs connect with a curved branch between cards, carrying a heart
 *   (couple) or broken heart (former partner) plus leaves;
 * - children branch with cubic bezier curves from the parents' group anchor
 *   (couple midpoint or single-parent bottom) with leaves;
 * - parent-child subtypes and married/partnered are visually collapsed to the
 *   same branch language; subtype data remains in the tree snapshot/detail.
 */
export function buildTreeFlowModel(params: {
  tree: FamilyTreeData;
  selectedMemberId: string | null;
  foldBadgeByMemberId?: Readonly<Record<string, number>>;
  arrivingMemberIds?: readonly string[];
}): { nodes: TreeFlowNode[]; edges: TreeFlowEdge[] } {
  const { tree, selectedMemberId, foldBadgeByMemberId = {}, arrivingMemberIds = [] } = params;
  const { layout } = tree.summary;
  const cardWidth = layout.cardWidth;
  const cardHeight = layout.cardHeight;
  const memberById = new Map(tree.members.map((member) => [member.memberId, member]));
  const arriving = new Set(arrivingMemberIds);
  const generationValues = [
    ...new Set(tree.members.map((member) => member.effectiveGeneration)),
  ].sort((first, second) => first - second);
  const rowIndexByGeneration = new Map(
    generationValues.map((generation, rowIndex) => [generation, rowIndex]),
  );
  const rowIndexOf = (member: TreeMemberView): number =>
    rowIndexByGeneration.get(member.effectiveGeneration) ?? 0;
  const centerX = (member: TreeMemberView): number => member.position.x + cardWidth / 2;
  const bottomY = (member: TreeMemberView): number => member.position.y + cardHeight;
  const partnerLineY = (member: TreeMemberView): number =>
    member.position.y + cardHeight * PARTNER_LINE_Y_RATIO;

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

  const drafts: EdgeDraft[] = [];
  const partnerPairSet = new Set<string>();
  for (const relationship of tree.relationships) {
    if (relationship.kind !== "partner") continue;
    if (!memberById.has(relationship.fromMemberId) || !memberById.has(relationship.toMemberId)) {
      continue;
    }
    partnerPairSet.add([relationship.fromMemberId, relationship.toMemberId].sort().join("|"));
  }

  // Partner / former-partner branches.
  const partnerEntries = tree.relationships
    .filter((relationship) => relationship.kind === "partner")
    .flatMap((relationship) => {
      const from = memberById.get(relationship.fromMemberId);
      const to = memberById.get(relationship.toMemberId);
      if (!from || !to) return [];
      const [left, right] =
        from.position.x <= to.position.x ? ([from, to] as const) : ([to, from] as const);
      const leftEdgeX = left.position.x + cardWidth;
      const rightEdgeX = right.position.x;
      const leftY = partnerLineY(left);
      const rightY = partnerLineY(right);
      return [
        {
          relationship,
          left,
          right,
          curve: buildPartnerCurve({ leftEdgeX, leftY, rightEdgeX, rightY }),
          minRow: Math.min(rowIndexOf(left), rowIndexOf(right)),
          sortX: left.position.x,
          sortY: left.position.y,
        },
      ];
    })
    .sort(
      (first, second) =>
        first.sortX - second.sortX ||
        first.sortY - second.sortY ||
        first.relationship.relationshipId.localeCompare(second.relationship.relationshipId),
    );

  partnerEntries.forEach((entry, pairIndex) => {
    const { relationship, left, right, curve, minRow } = entry;
    const hasArrival = arriving.has(left.memberId) || arriving.has(right.memberId);
    const delayMs = hasArrival
      ? TREE_LIVING.arrivalBranchDelayMs
      : clamp(
          TREE_LIVING.partnerBranchBaseDelayMs +
            minRow * TREE_LIVING.branchRowStaggerMs +
            pairIndex * TREE_LIVING.branchGroupStaggerMs,
          TREE_LIVING.arrivalBranchDelayMs,
          TREE_LIVING.maxBranchDelayMs,
        );
    drafts.push({
      id: relationship.relationshipId,
      source: left.memberId,
      target: right.memberId,
      sourceHandle: "right",
      targetHandle: "left",
      tone: "partner",
      curve,
      strokeWidth: TREE_LIVING.partnerStrokeWidth,
      delayMs,
      durationMs: hasArrival ? TREE_LIVING.arrivalBranchDurationMs : TREE_LIVING.branchDurationMs,
      relationshipIds: [relationship.relationshipId],
      ...highlightState(selectedMemberId, [left.memberId, right.memberId]),
      arriving: hasArrival,
      leafTsKind: "partner",
      minLeaves: 2,
      heart: {
        kind: relationship.subtype === "former" ? "former" : "couple",
        delayMs: hasArrival
          ? TREE_LIVING.arrivalHeartDelayMs
          : delayMs + TREE_LIVING.heartDelayOffsetMs,
      },
    });
  });

  // Parent groups: children sharing the exact same visible parent set.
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

  type ChildGroupEntry = {
    child: TreeMemberView;
    relationships: TreeRelationshipView[];
  };
  const groupMap = new Map<string, { parentIds: string[]; children: ChildGroupEntry[] }>();
  for (const [childId, relationships] of parentRelationshipsByChild) {
    const child = memberById.get(childId);
    if (!child) continue;
    const parentIds = uniqueIds(
      relationships.map((relationship) => relationship.fromMemberId),
    ).sort();
    const key = parentIds.join("|");
    const group = groupMap.get(key) ?? { parentIds, children: [] };
    group.children.push({ child, relationships });
    groupMap.set(key, group);
  }

  const groups = [...groupMap.entries()]
    .map(([groupKey, group]) => {
      const parents = group.parentIds
        .map((id) => memberById.get(id))
        .filter((member): member is TreeMemberView => member !== undefined)
        .sort((first, second) => centerX(first) - centerX(second));
      const firstParent = parents[0];
      if (!firstParent) return null;
      const rowIndex = Math.min(...parents.map((parent) => rowIndexOf(parent)));
      const averageX = parents.reduce((sum, parent) => sum + centerX(parent), 0) / parents.length;
      return { groupKey, group, parents, rowIndex, averageX };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .sort(
      (first, second) =>
        first.rowIndex - second.rowIndex ||
        first.averageX - second.averageX ||
        first.groupKey.localeCompare(second.groupKey),
    );

  groups.forEach(({ groupKey, group, parents, rowIndex }, groupIndex) => {
    const parentAnchor = parents[0];
    const firstChild = group.children[0]?.child;
    if (!parentAnchor || !firstChild) return;

    let pairedPair: [TreeMemberView, TreeMemberView] | null = null;
    for (let leftIndex = 0; leftIndex < parents.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < parents.length; rightIndex += 1) {
        const leftMember = parents[leftIndex];
        const rightMember = parents[rightIndex];
        if (!leftMember || !rightMember) continue;
        const pairKey = [leftMember.memberId, rightMember.memberId].sort().join("|");
        if (
          partnerPairSet.has(pairKey) &&
          Math.abs(leftMember.position.y - rightMember.position.y) < 1
        ) {
          pairedPair = [leftMember, rightMember];
          break;
        }
      }
      if (pairedPair) break;
    }

    const anchor: TreeLivingPoint = pairedPair
      ? {
          x: (centerX(pairedPair[0]) + centerX(pairedPair[1])) / 2,
          y: partnerLineY(pairedPair[0]) + COUPLE_STEM_DROP,
        }
      : parents.length === 1 && parentAnchor
        ? {
            x: centerX(parentAnchor),
            y: bottomY(parentAnchor) + BRANCH_TARGET_GAP,
          }
        : {
            x: parents.reduce((sum, parent) => sum + centerX(parent), 0) / parents.length,
            y:
              parents.reduce((max, parent) => Math.max(max, bottomY(parent)), 0) +
              BRANCH_TARGET_GAP,
          };

    const parentIdSet = new Set(group.parentIds);
    const parentPartnerRelationships = tree.relationships.filter(
      (relationship) =>
        relationship.kind === "partner" &&
        parentIdSet.has(relationship.fromMemberId) &&
        parentIdSet.has(relationship.toMemberId),
    );
    const allRelationshipIds = collectRelationshipIds([
      ...group.children.flatMap((entry) => entry.relationships),
      ...parentPartnerRelationships,
    ]);

    const targets = group.children
      .map((entry) => ({
        entry,
        x: centerX(entry.child),
        point: {
          x: centerX(entry.child),
          y: entry.child.position.y - BRANCH_TARGET_GAP,
        },
      }))
      .sort(
        (first, second) =>
          first.x - second.x ||
          first.entry.child.memberId.localeCompare(second.entry.child.memberId),
      );
    if (targets.length === 0) return;

    const relatedIds = uniqueIds([
      ...group.parentIds,
      ...targets.map((target) => target.entry.child.memberId),
    ]);
    const arrivalGroup =
      relatedIds.some((id) => arriving.has(id)) &&
      targets.some((target) => arriving.has(target.entry.child.memberId));
    const baseDelay = clamp(
      TREE_LIVING.branchBaseDelayMs +
        rowIndex * TREE_LIVING.branchRowStaggerMs +
        groupIndex * TREE_LIVING.branchGroupStaggerMs,
      TREE_LIVING.branchBaseDelayMs,
      TREE_LIVING.maxBranchDelayMs,
    );
    const groupDelay = arrivalGroup ? TREE_LIVING.arrivalBranchDelayMs : baseDelay;
    const stemWidth = Math.max(
      TREE_LIVING.minBranchWidth,
      TREE_LIVING.trunkStrokeWidth - rowIndex * 1.05,
    );
    const childWidth = Math.max(TREE_LIVING.minBranchWidth, stemWidth * 0.62);
    const minTargetY = Math.min(...targets.map((target) => target.point.y));
    const gap = minTargetY - anchor.y;
    const useSharedStem = targets.length > 1 && gap > 26;
    let hub: TreeLivingPoint = anchor;

    if (useSharedStem) {
      const avgTargetX = targets.reduce((sum, target) => sum + target.point.x, 0) / targets.length;
      hub = {
        x: anchor.x + (avgTargetX - anchor.x) * 0.12,
        y: anchor.y + clamp(gap * 0.42, 20, 88),
      };
      const wiggle =
        (treeLivingUnit(groupKey, 11) - 0.5) * 14 + (pairedPair ? 0 : groupIndex % 2 ? 6 : -6);
      const stemCurve: TreeLivingCurve = {
        p0: anchor,
        p1: { x: anchor.x + wiggle, y: anchor.y + (hub.y - anchor.y) * 0.5 },
        p2: { x: hub.x - wiggle * 0.55, y: hub.y - (hub.y - anchor.y) * 0.3 },
        p3: hub,
      };
      drafts.push({
        id: `parent-stem:${groupKey}`,
        source: parentAnchor.memberId,
        target: firstChild.memberId,
        sourceHandle: "bottom",
        targetHandle: "top",
        tone: "trunk",
        curve: stemCurve,
        strokeWidth: stemWidth,
        delayMs: groupDelay,
        durationMs: arrivalGroup ? TREE_LIVING.arrivalBranchDurationMs : TREE_LIVING.stemDurationMs,
        relationshipIds: allRelationshipIds,
        ...highlightState(selectedMemberId, group.parentIds),
        arriving: arrivalGroup,
        leafTsKind: "parent",
        minLeaves: 1,
      });
    }

    targets.forEach((target, childIndex) => {
      const { entry, point } = target;
      const childArriving = arriving.has(entry.child.memberId);
      const from = useSharedStem ? hub : anchor;
      const curve = buildBranchCurve({
        from,
        to: point,
        seed: `${groupKey}:${entry.child.memberId}`,
      });
      const delayMs = childArriving
        ? TREE_LIVING.arrivalBranchDelayMs
        : clamp(
            groupDelay + 70 + childIndex * TREE_LIVING.branchChildStaggerMs,
            TREE_LIVING.branchBaseDelayMs,
            TREE_LIVING.maxBranchDelayMs + 180,
          );
      const relationshipIds =
        targets.length === 1
          ? allRelationshipIds
          : collectRelationshipIds([...entry.relationships, ...parentPartnerRelationships]);
      drafts.push({
        id: `parent-branch:${entry.child.memberId}`,
        source: parentAnchor.memberId,
        target: entry.child.memberId,
        sourceHandle: "bottom",
        targetHandle: "top",
        tone: "parent",
        curve,
        strokeWidth: useSharedStem
          ? childWidth
          : Math.max(TREE_LIVING.minBranchWidth, stemWidth * 0.72),
        delayMs,
        durationMs: childArriving
          ? TREE_LIVING.arrivalBranchDurationMs
          : TREE_LIVING.branchDurationMs,
        relationshipIds,
        ...highlightState(selectedMemberId, [entry.child.memberId, ...group.parentIds]),
        arriving: childArriving,
        leafTsKind: "parent",
        minLeaves: 1,
      });
    });
  });

  const leafAllocation = allocateLivingLeafCounts({
    branches: drafts.map((draft) => ({
      id: draft.id,
      curve: draft.curve,
      minLeaves: draft.minLeaves,
    })),
    memberCount: tree.members.length,
  });

  const edges: TreeFlowEdge[] = drafts.map((draft) => {
    const count = leafAllocation.get(draft.id) ?? 0;
    const ts =
      draft.leafTsKind === "partner" ? partnerLeafTs(count) : defaultLeafTs(count).slice(0, count);
    const leaves: TreeLivingLeaf[] = ts.map((t, index) =>
      createLivingLeaf({
        branchId: draft.id,
        curve: draft.curve,
        index,
        t,
        branchDelayMs: draft.delayMs,
        branchDurationMs: draft.durationMs,
      }),
    );
    const heartPoint = draft.heart ? cubicPoint(draft.curve, 0.5) : null;
    const data: TreeRelationshipEdgeData = {
      tone: draft.tone,
      segments: [{ path: cubicPath(draft.curve) }],
      relationshipIds: draft.relationshipIds,
      strokeWidth: draft.strokeWidth,
      branchDelayMs: draft.delayMs,
      branchDurationMs: draft.durationMs,
      leaves,
      ...(draft.heart && heartPoint
        ? {
            heart: {
              kind: draft.heart.kind,
              x: Math.round(heartPoint.x * 100) / 100,
              y: Math.round(heartPoint.y * 100) / 100,
              delayMs: draft.heart.delayMs,
            },
          }
        : {}),
      ...(draft.arriving ? { arriving: true } : {}),
      ...(draft.highlighted !== undefined
        ? { highlighted: draft.highlighted, dimmed: draft.dimmed }
        : {}),
    };
    return {
      id: draft.id,
      type: "relationship",
      source: draft.source,
      target: draft.target,
      sourceHandle: draft.sourceHandle,
      targetHandle: draft.targetHandle,
      data,
      selectable: false,
      focusable: false,
    };
  });

  return { nodes, edges };
}
