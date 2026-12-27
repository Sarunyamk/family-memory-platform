import {
  PARENT_CHILD_SUBTYPES,
  PARTNER_SUBTYPES,
  type RelationshipKind,
  type RelationshipSubtype,
} from "@/domain/constants/relationships";
import { MEMBER_LIFE_STATUS_PRESENTATION } from "@/features/members/constants/member-display";
import type { TreeFilterOption } from "../types";

export const TREE_FILTER_ALL_VALUE = "all";

export const TREE_LIFE_STATUS_FILTER_OPTIONS: readonly TreeFilterOption[] = Object.entries(
  MEMBER_LIFE_STATUS_PRESENTATION,
).map(([value, presentation]) => ({
  value,
  label: presentation.label,
}));

export const TREE_RELATIONSHIP_LABELS: Record<RelationshipSubtype, string> = {
  biological: "พ่อแม่สายเลือด",
  adoptive: "พ่อแม่บุญธรรม",
  step: "พ่อแม่เลี้ยง",
  foster: "พ่อแม่อุปถัมภ์",
  unknown: "ไม่ทราบประเภท",
  married: "คู่สมรส",
  partnered: "คู่ครอง",
  former: "อดีตคู่",
};

/**
 * Distinct dash patterns for every relationship subtype. Combined with edge
 * labels and arrowheads (parent-child only), relationship meaning never relies
 * on color alone.
 */
export const TREE_EDGE_DASH: Record<RelationshipSubtype, string | undefined> = {
  biological: undefined,
  adoptive: "10 6",
  step: "6 4",
  foster: "2 5",
  unknown: "14 4 2 4",
  married: "10 5",
  partnered: "3 5",
  former: "12 3 3 3",
};

export const TREE_LEGEND_ITEMS: ReadonlyArray<{
  kind: RelationshipKind;
  subtype: RelationshipSubtype;
  label: string;
}> = [
  ...PARENT_CHILD_SUBTYPES.map((subtype) => ({
    kind: "parent_child" as const,
    subtype,
    label: TREE_RELATIONSHIP_LABELS[subtype],
  })),
  ...PARTNER_SUBTYPES.map((subtype) => ({
    kind: "partner" as const,
    subtype,
    label: TREE_RELATIONSHIP_LABELS[subtype],
  })),
];

export const TREE_STORAGE_PREFIX = "ourroots:tree:viewport:";

export const TREE_MOTION_DURATION_MS = 280;

/** Stagger newly revealed fold generations when the branch expands. */
export const TREE_FOLD_GENERATION_STAGGER_MS = 70;
/** Small sibling stagger inside one generation so waves stay legible. */
export const TREE_FOLD_SIBLING_STAGGER_MS = 28;
/** Relationship arrival: new/changed edges draw along their path. */
export const TREE_EDGE_DRAW_DURATION_MS = 360;
/** Relationship removal: old edge ghosts fade before unmounting. */
export const TREE_EDGE_FADE_DURATION_MS = 280;
/** Grace period before clearing relationship arrival motion state. */
export const TREE_EDGE_ARRIVAL_BUFFER_MS = 100;
/** New member arrival: branch starts first, then the card is dealt from the deck. */
export const TREE_DEAL_BRANCH_LEAD_MS = 160;
/** Card deal transition/animation duration. */
export const TREE_DEAL_DURATION_MS = 360;
/** Stagger new member cards by generation and sibling order. */
export const TREE_DEAL_GENERATION_STAGGER_MS = 70;
export const TREE_DEAL_SIBLING_STAGGER_MS = 28;
/** Grace period before clearing member deal motion state. */
export const TREE_DEAL_BUFFER_MS = 100;
/** How long the workspace keeps a consumed member arrival event. */
export const TREE_MEMBER_ARRIVAL_EVENT_TTL_MS = 4000;
/** Outside-branch temporary view enter/exit and canvas return choreography. */
export const TREE_TEMP_VIEW_ENTER_DURATION_MS = 220;
export const TREE_TEMP_VIEW_EXIT_DURATION_MS = 180;
export const TREE_TEMP_VIEW_BOARD_RETURN_MS = 220;
