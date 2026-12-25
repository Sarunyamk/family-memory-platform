import { MEMBER_CUSTODY_CONTENT } from "../constants/member-custody-content";
import type { MemberCustodyUser, MemberHelperView } from "../types";

/** Fallback display label when a user has neither nickname nor username. */
export function formatCustodyUserFallback(userId: string): string {
  return `${MEMBER_CUSTODY_CONTENT.fallbackUserLabelPrefix}${userId.slice(0, 8)}`;
}

/** Human-readable option label: nickname plus username when both differ. */
export function formatCustodyUserLabel(
  user: Pick<MemberCustodyUser, "displayName" | "username">,
): string {
  if (user.username && user.username !== user.displayName) {
    return `${user.displayName} (${user.username})`;
  }
  return user.displayName;
}

/** Users eligible to become a new helper: active family users not already helpers. */
export function filterAddableHelperCandidates(params: {
  users: readonly MemberCustodyUser[];
  helpers: readonly Pick<MemberHelperView, "userId">[];
}): MemberCustodyUser[] {
  const helperIds = new Set(params.helpers.map((helper) => helper.userId));
  return params.users.filter((user) => !helperIds.has(user.userId));
}

/** Users eligible for custodian reassignment: exclude the current custodian. */
export function filterCustodianCandidates(params: {
  users: readonly MemberCustodyUser[];
  custodianUserId: string | null;
}): MemberCustodyUser[] {
  if (!params.custodianUserId) return [...params.users];
  return params.users.filter((user) => user.userId !== params.custodianUserId);
}

/** Effective checkbox state for one helper in the owner confirmation list. */
export function isConfirmHelperSelected(
  helper: Pick<MemberHelperView, "userId" | "status">,
  overrides: Readonly<Record<string, boolean>>,
): boolean {
  return overrides[helper.userId] ?? helper.status === "active";
}

/** User ids that will remain active when the confirmation is submitted. */
export function resolveConfirmHelperSelection(
  helpers: readonly Pick<MemberHelperView, "userId" | "status">[],
  overrides: Readonly<Record<string, boolean>>,
): string[] {
  return helpers
    .filter((helper) => isConfirmHelperSelected(helper, overrides))
    .map((helper) => helper.userId);
}

/** Whether the confirmation selection differs from the current active helpers. */
export function isConfirmSelectionChanged(
  helpers: readonly Pick<MemberHelperView, "userId" | "status">[],
  selectedIds: readonly string[],
): boolean {
  const activeIds = new Set(
    helpers.filter((helper) => helper.status === "active").map((helper) => helper.userId),
  );
  const selected = new Set(selectedIds);
  if (activeIds.size !== selected.size) return true;
  for (const id of selected) {
    if (!activeIds.has(id)) return true;
  }
  return false;
}
