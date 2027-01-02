import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { FamilyExportsExplorer } from "@/features/family-exports/components/family-exports-explorer";
import { FAMILY_EXPORTS_CONTENT } from "@/features/family-exports/constants/family-exports-content";
import { loadFamilyExportsPageData } from "@/features/family-exports/server/load-family-exports-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyExportsPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyExportsPage({ params }: FamilyExportsPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/exports`,
  });
  const data = await loadFamilyExportsPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {FAMILY_EXPORTS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">
              {FAMILY_EXPORTS_CONTENT.pageEyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {FAMILY_EXPORTS_CONTENT.pageTitle}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${FAMILY_EXPORTS_CONTENT.pageDescriptionPrefix}${context.family.name}`}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <FamilyExportsExplorer
            familyId={familyId}
            initialExports={data.exports}
            initialPageInfo={data.pageInfo}
          />
        ) : (
          <EmptyState
            title={FAMILY_EXPORTS_CONTENT.noAccessTitle}
            description={FAMILY_EXPORTS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {FAMILY_EXPORTS_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/exports", FamilyExportsPage);
