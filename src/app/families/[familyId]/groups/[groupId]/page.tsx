import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { GroupLeaveControl } from "@/features/groups/components/group-leave-control";
import { GroupMembersManager } from "@/features/groups/components/group-members-manager";
import { GroupReadOnlyDetails } from "@/features/groups/components/group-readonly-details";
import { GroupTreeRootSection } from "@/features/groups/components/group-tree-root-section";
import { GROUP_MEMBERS_CONTENT } from "@/features/groups/constants/group-members-content";
import { GROUPS_CONTENT } from "@/features/groups/constants/groups-content";
import { loadGroupDetailPageData } from "@/features/groups/server/load-group-detail-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type GroupDetailPageProps = {
  params: Promise<{ familyId: string; groupId: string }>;
};

async function GroupDetailPage({ params }: GroupDetailPageProps) {
  const { familyId, groupId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/groups/${groupId}`,
  });
  const data = await loadGroupDetailPageData({
    actor: context.session.user,
    familyId,
    groupId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/groups`} variant="ghost">
              {GROUP_MEMBERS_CONTENT.backToGroupsLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{GROUP_MEMBERS_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {data.canAccess ? data.group.name : GROUP_MEMBERS_CONTENT.titleFallback}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {data.canAccess
                ? (data.group.description ?? GROUPS_CONTENT.noDescription)
                : `${GROUP_MEMBERS_CONTENT.eyebrow} · ${context.family.name}`}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <div className="flex flex-col gap-5">
            {data.canManage ? (
              <>
                <GroupMembersManager
                  familyId={familyId}
                  groupId={groupId}
                  initialGroup={data.group}
                  candidates={data.candidates}
                />
                <GroupTreeRootSection
                  familyId={familyId}
                  groupId={groupId}
                  initialTreeRevision={data.treeRoot.treeRevision}
                  initialRootMemberIds={data.treeRoot.rootMemberIds}
                  memberOptions={data.treeRoot.memberOptions}
                  canManage={data.treeRoot.canManage}
                />
              </>
            ) : (
              <GroupReadOnlyDetails
                members={data.group.members}
                ownerUserId={data.group.ownerUserId}
                memberOptions={data.treeRoot.memberOptions}
                rootMemberIds={data.treeRoot.rootMemberIds}
              />
            )}
            {data.isMember ? (
              <GroupLeaveControl
                familyId={familyId}
                groupId={groupId}
                groupRevision={data.group.groupRevision}
                isOwner={data.isOwner}
              />
            ) : null}
          </div>
        ) : (
          <EmptyState
            title={GROUP_MEMBERS_CONTENT.noAccessTitle}
            description={GROUP_MEMBERS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href={`/families/${familyId}/groups`} variant="secondary">
                {GROUP_MEMBERS_CONTENT.backToGroupsLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/groups/[groupId]", GroupDetailPage);
