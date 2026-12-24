import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeRootCandidate } from "../types";
import { TreeRootSetter } from "./tree-root-setter";

export type TreeRootUnsetProps = {
  familyId: string;
  groupId: string | null;
  treeRevision: number;
  canManageRoot: boolean;
  rootCandidates: readonly TreeRootCandidate[];
  onSaved: () => void;
};

/** Honest empty state when the family tree root has not been configured. */
export function TreeRootUnset({
  familyId,
  groupId,
  treeRevision,
  canManageRoot,
  rootCandidates,
  onSaved,
}: TreeRootUnsetProps) {
  const canShowSetter = canManageRoot && rootCandidates.length > 0;
  return (
    <div className="flex flex-col gap-4">
      <EmptyState
        illustration={<AtteeMascot size="md" state="empty" className="mx-auto" />}
        title={groupId ? TREE_CONTENT.rootUnsetTitleGroup : TREE_CONTENT.rootUnsetTitle}
        description={
          groupId ? TREE_CONTENT.rootUnsetDescriptionGroup : TREE_CONTENT.rootUnsetDescription
        }
        className="rounded-[22px] border-gold-soft/70 bg-surface/90 px-5 py-7 shadow-soft"
        action={
          <ButtonLink href={`/families/${familyId}/members`} variant="secondary">
            {TREE_CONTENT.viewAllMembersLabel}
          </ButtonLink>
        }
      />
      {canShowSetter ? (
        <Card className="rounded-[22px] border-gold-soft/70">
          <CardHeader>
            <CardTitle as="h2">{TREE_CONTENT.rootSetterTitle}</CardTitle>
            <CardDescription>
              {groupId
                ? TREE_CONTENT.rootSetterDescriptionGroup
                : TREE_CONTENT.rootSetterDescription}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TreeRootSetter
              familyId={familyId}
              groupId={groupId}
              treeRevision={treeRevision}
              candidates={rootCandidates}
              currentRootMemberIds={[]}
              onSaved={onSaved}
            />
          </CardContent>
        </Card>
      ) : (
        <p className="text-body text-muted">
          {canManageRoot
            ? TREE_CONTENT.rootEmptyCandidates
            : groupId
              ? TREE_CONTENT.rootUnsetPermissionNoteGroup
              : TREE_CONTENT.rootUnsetPermissionNote}
        </p>
      )}
    </div>
  );
}
