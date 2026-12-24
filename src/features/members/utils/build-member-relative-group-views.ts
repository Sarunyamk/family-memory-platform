import { MEMBER_RELATIVE_GROUP_LABELS } from "../constants/member-display";
import type { MemberRelativeApiGroup, MemberRelativeGroupView } from "../types";

export function buildMemberRelativeGroupViews(
  groups: readonly MemberRelativeApiGroup[],
): readonly MemberRelativeGroupView[] {
  return groups.map((group) => ({
    label: MEMBER_RELATIVE_GROUP_LABELS[group.kind],
    members: group.members,
  }));
}
