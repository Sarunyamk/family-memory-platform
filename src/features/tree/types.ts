import type { Edge, Node } from "@xyflow/react";
import type { ExportFormat, ExportKind, ExportStatus } from "@/domain/constants/exports";
import type { MemberLifeStatus } from "@/domain/constants/members";
import type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
import type { TreeRootState } from "@/domain/constants/tree";
import type { BadgeTone } from "@/lib/constants/ui/badge";
import type { MemberDisplayImageApiView, MemberImageApiView } from "@/features/members/types";

export type TreeViewMode = "tree" | "list";

export type TreeLayoutInfo = {
  width: number;
  height: number;
  cardWidth: number;
  cardHeight: number;
  columnGap: number;
  rowGap: number;
  padding: number;
  rowCount: number;
  columnCount: number;
};

export type TreeMemberView = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  deathYear: number | null;
  lifeStatus: MemberLifeStatus;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  portrait?: MemberImageApiView | null;
  cardImage?: MemberImageApiView | null;
  displayImage?: MemberDisplayImageApiView | null;
  position: { x: number; y: number };
};

export type TreeMemberDisplaySource = Omit<TreeMemberView, "position">;

export type TreeDirectoryMember = TreeMemberDisplaySource;

export type TreeRelationshipView = {
  relationshipId: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
};

export type TreeContextInfo = {
  rootContext: "family" | "group";
  groupContext: string | null;
  groupName: string | null;
  rootState: TreeRootState;
  rootMemberIds: string[];
};

export type FamilyTreeData = {
  familyId: string;
  treeRevision: number;
  context: TreeContextInfo;
  summary: {
    activeMemberCount: number;
    visibleMemberCount: number;
    hiddenMemberCount: number;
    relationshipCount: number;
    generationCount: number;
    layout: TreeLayoutInfo;
  };
  members: TreeMemberView[];
  relationships: TreeRelationshipView[];
};

export type TreeRootCandidate = {
  memberId: string;
  nickname: string;
  alias: string | null;
  effectiveGeneration: number;
};

export type TreeFilterOption = {
  value: string;
  label: string;
};

export type TreeMemberCardDisplay = {
  memberId: string;
  nickname: string;
  initial: string;
  alias: string | null;
  birthYearLabel: string;
  lifeYearsLabel: string;
  isDeceased: boolean;
  generationNumeral: string;
  portraitVariant: number;
  imageMediaId: string | null;
  lifeStatusLabel: string;
  lifeStatusTone: BadgeTone;
  generationLabel: string;
  generationTone: BadgeTone;
  generationConflict: boolean;
  isRoot: boolean;
  isSelected: boolean;
};

export type TreeMemberNodeData = {
  memberId: string;
  familyId: string;
  nickname: string;
  initial: string;
  alias: string | null;
  birthYearLabel: string;
  lifeYearsLabel: string;
  isDeceased: boolean;
  generationNumeral: string;
  portraitVariant: number;
  imageMediaId: string | null;
  lifeStatusLabel: string;
  lifeStatusTone: BadgeTone;
  generationLabel: string;
  generationTone: BadgeTone;
  isRoot: boolean;
  isSelected: boolean;
  entranceIndex: number;
  foldBadgeCount: number | null;
};

export type TreeBranchFold = {
  key: string;
  parentMemberIds: string[];
  childMemberIds: string[];
  representativeParentId: string;
  collapsed: boolean;
};

export type TreeBranchFoldControl = {
  key: string;
  collapsed: boolean;
  toggleCount: number;
  childCount: number;
};

export type TreeFlowNode = Node<TreeMemberNodeData, "member">;

export type TreeRelationshipEdgeData = {
  tone: "parent" | "partner" | "trunk";
  segments: Array<{ path: string; dash?: string }>;
  relationshipIds: string[];
  strokeWidth?: number;
  branchDelayMs?: number;
  branchDurationMs?: number;
  leaves?: TreeLivingLeaf[];
  heart?: {
    kind: "couple" | "former";
    x: number;
    y: number;
    delayMs: number;
  };
  arriving?: boolean;
  arrivalKey?: number;
  replayKey?: string;
  motion?: "draw";
  highlighted?: boolean;
  dimmed?: boolean;
};

export type TreeEdgeArrivalIntent = {
  treeRevision: number;
  addedRelationshipIds: string[];
  removedRelationshipIds: string[];
};

export type TreeEdgeSnapshot = {
  id: string;
  tone: "parent" | "partner" | "trunk";
  segments: Array<{ path: string; dash?: string }>;
  relationshipIds: string[];
};

export type TreeFlowEdge = Edge<TreeRelationshipEdgeData, "relationship">;

export type TreeFocusRequest = {
  memberId: string;
  nonce: number;
};

export type TreeFoldPosition = {
  x: number;
  y: number;
};

export type TreeFoldMotionDescriptor =
  | {
      kind: "collapse";
      nonce: number;
      targets: Record<string, TreeFoldPosition>;
    }
  | {
      kind: "expand";
      nonce: number;
      starts: Record<string, TreeFoldPosition>;
      delaysMs: Record<string, number>;
    };

export type TreeMemberArrivalIntent = {
  treeRevision: number;
  memberIds: string[];
};

export type TreeMemberArrivalEvent = {
  nonce: number;
  memberIds: string[];
};

export type TreeMemberDeal = {
  memberId: string;
  start: TreeFoldPosition;
  delayMs: number;
};

export type TreeMemberDealPlan = {
  deckCenter: TreeFoldPosition;
  deals: TreeMemberDeal[];
};

export type TreeLivingPoint = {
  x: number;
  y: number;
};

export type TreeLivingLeaf = {
  id: string;
  branchId: string;
  x: number;
  y: number;
  angle: number;
  scale: number;
  tone: 0 | 1 | 2 | 3;
  delayMs: number;
  swayDelayMs: number;
  swayDurationMs: number;
};

export type TreeLivingGeneration = {
  rowIndex: number;
  generation: number;
  numberLabel: string;
  label: string;
  y: number;
  minY: number;
  maxY: number;
  count: number;
};

export type TreeLivingGenerationModel = {
  width: number;
  height: number;
  generations: TreeLivingGeneration[];
};

export type TreeLivingLeafFallItem = {
  id: string;
  startX: number;
  startY: number;
  driftX: number;
  driftY: number;
  spin: number;
  delayMs: number;
  durationMs: number;
  scale: number;
  tone: 0 | 1 | 2 | 3;
};

export type TreeLivingLeafBurst = {
  id: string;
  x: number;
  y: number;
  items: TreeLivingLeafFallItem[];
};

export type StoredTreeViewport = {
  x: number;
  y: number;
  zoom: number;
};

export type TreeRootSelectionResult =
  { ok: true; memberIds: string[] } | { ok: false; message: string };

export type SetTreeRootResponseData = {
  scope: "family" | "group";
  familyId: string;
  groupId: string | null;
  memberIds: string[];
  treeRevision: number;
};

export type TreeBranchOption = {
  id: string | null;
  label: string;
};

export type TreeRootScopeKind = "family" | "group";

export type TreePdfExportScope = "whole" | "branch" | "generation_range";

export type TreePdfExportRequestInput = {
  scope: TreePdfExportScope;
  rootContext?: "family" | "group";
  groupContext?: string;
  generationFrom?: number;
  generationTo?: number;
};

export type TreePdfExportJobView = {
  exportId: string;
  kind: ExportKind;
  format: ExportFormat;
  status: ExportStatus;
  familyId: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  fileSize: number | null;
  invalidatedAt: string | null;
  invalidationReason: string | null;
  errorCode: string | null;
};
