import { ButtonLink } from "@/components/ui/button-link";
import { TREE_CONTENT } from "../constants/tree-content";

export type TreeHiddenMembersNoteProps = {
  familyId: string;
  visibleMemberCount: number;
  activeMemberCount: number;
  hiddenMemberCount: number;
};

/** Never silently drops members outside the visible branch; links to the directory. */
export function TreeHiddenMembersNote({
  familyId,
  visibleMemberCount,
  activeMemberCount,
  hiddenMemberCount,
}: TreeHiddenMembersNoteProps) {
  return hiddenMemberCount > 0 ? (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-surface/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-body text-ink-2">
          {TREE_CONTENT.hiddenMembersPrefix} {visibleMemberCount} {TREE_CONTENT.hiddenMembersMiddle}{" "}
          {activeMemberCount} {TREE_CONTENT.hiddenMembersSuffix}
        </p>
        <p className="text-meta text-muted">
          {TREE_CONTENT.hiddenMembersMorePrefix} {hiddenMemberCount}{" "}
          {TREE_CONTENT.hiddenMembersMoreSuffix}
        </p>
      </div>
      <ButtonLink href={`/families/${familyId}/members`} variant="secondary">
        {TREE_CONTENT.viewAllMembersLabel}
      </ButtonLink>
    </div>
  ) : null;
}
