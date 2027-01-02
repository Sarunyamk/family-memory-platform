import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AccessExplorer } from "@/features/access/components/access-explorer";
import { ACCESS_CONTENT } from "@/features/access/constants/access-content";
import { loadFamilyAccessPageData } from "@/features/access/server/load-family-access-page-data";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyAccessPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyAccessPage({ params }: FamilyAccessPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/access`,
  });
  const data = await loadFamilyAccessPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {ACCESS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{ACCESS_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {ACCESS_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${ACCESS_CONTENT.description} · ${context.family.name}`}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <AccessExplorer
            familyId={familyId}
            isSuperAdmin={data.isSuperAdmin}
            initialMembers={data.members}
            initialOverrides={data.overrides}
            initialPageInfo={data.pageInfo}
            initialAuthorizationRevision={data.authorizationRevision}
            groups={data.groups}
            initialCreationGrants={data.creationGrants}
          />
        ) : (
          <EmptyState
            title={ACCESS_CONTENT.noAccessTitle}
            description={ACCESS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {ACCESS_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/access", FamilyAccessPage);
