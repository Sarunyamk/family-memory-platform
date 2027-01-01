import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { GroupsExplorer } from "@/features/groups/components/groups-explorer";
import { GROUPS_CONTENT } from "@/features/groups/constants/groups-content";
import { loadFamilyGroupsPageData } from "@/features/groups/server/load-family-groups-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyGroupsPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyGroupsPage({ params }: FamilyGroupsPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/groups`,
  });
  const data = await loadFamilyGroupsPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {GROUPS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{GROUPS_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {GROUPS_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${GROUPS_CONTENT.description} · ${context.family.name}`}
            </p>
          </header>
        </div>
        <GroupsExplorer
          familyId={familyId}
          initialGroups={data.groups}
          canCreate={data.canCreate}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/groups", FamilyGroupsPage);
