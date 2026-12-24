import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeRootCandidate } from "../types";
import { TreeRootSetter, type TreeRootSetterProps } from "./tree-root-setter";

export type TreeRootSettingsProps = Omit<TreeRootSetterProps, "onSaved"> & {
  candidates: readonly TreeRootCandidate[];
  onSaved: () => void;
};

/** Compact collapsible root-setting panel for a configured family tree. */
export function TreeRootSettings({
  familyId,
  groupId,
  treeRevision,
  candidates,
  currentRootMemberIds,
  onSaved,
}: TreeRootSettingsProps) {
  const currentNames = currentRootMemberIds
    .map(
      (memberId) =>
        candidates.find((candidate) => candidate.memberId === memberId)?.nickname ?? "—",
    )
    .join(" · ");
  return (
    <details className="group rounded-[18px] border border-gold-soft/70 bg-surface/90 shadow-soft backdrop-blur">
      <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-[18px] px-4 py-2.5 text-label font-semibold text-primary marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
            <path
              d="M5 19h3l9.5-9.5a2.1 2.1 0 0 0-3-3L5 16v3Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="m14 7 3 3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
          <span>
            {groupId ? TREE_CONTENT.rootSettingsSummaryGroup : TREE_CONTENT.rootSettingsSummary}
          </span>
        </span>
        <span className="hidden text-meta font-normal text-muted sm:inline">
          {TREE_CONTENT.rootSettingsCurrentPrefix} {currentNames}
        </span>
      </summary>
      <div className="border-t border-gold-soft/50 p-4 sm:p-5">
        <TreeRootSetter
          familyId={familyId}
          groupId={groupId}
          treeRevision={treeRevision}
          candidates={candidates}
          currentRootMemberIds={currentRootMemberIds}
          onSaved={onSaved}
        />
      </div>
    </details>
  );
}
