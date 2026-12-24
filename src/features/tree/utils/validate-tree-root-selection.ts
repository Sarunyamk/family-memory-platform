import { TREE_LIMITS } from "@/domain/constants/tree";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeRootSelectionResult } from "../types";

/**
 * Validates the root-setter selects before sending PUT /tree/root. The server
 * still rechecks capability, member activity, duplicates, and treeRevision.
 */
export function validateTreeRootSelection(params: {
  firstMemberId: string;
  secondMemberId: string;
  candidateIds: readonly string[];
}): TreeRootSelectionResult {
  const first = params.firstMemberId.trim();
  const second = params.secondMemberId.trim();
  if (first.length === 0) {
    return { ok: false, message: TREE_CONTENT.rootValidationRequired };
  }
  const memberIds = second.length > 0 && second !== first ? [first, second] : [first];
  if (second.length > 0 && second === first) {
    return { ok: false, message: TREE_CONTENT.rootValidationDuplicate };
  }
  if (memberIds.length > TREE_LIMITS.rootMemberMax) {
    return { ok: false, message: TREE_CONTENT.rootValidationTooMany };
  }
  const candidateIds = new Set(params.candidateIds);
  const hasUnknownMember = memberIds.some((memberId) => !candidateIds.has(memberId));
  if (hasUnknownMember) {
    return { ok: false, message: TREE_CONTENT.rootValidationInvalid };
  }
  return { ok: true, memberIds };
}
