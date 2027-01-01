import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { FamilyPrivacyRequestsExplorer } from "@/features/family-privacy-requests/components/family-privacy-requests-explorer";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "@/features/family-privacy-requests/constants/family-privacy-requests-content";
import { loadFamilyPrivacyRequestsPageData } from "@/features/family-privacy-requests/server/load-family-privacy-requests-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyPrivacyRequestsPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyPrivacyRequestsPage({ params }: FamilyPrivacyRequestsPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/privacy-requests`,
  });
  const data = await loadFamilyPrivacyRequestsPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.eyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.pageTitle}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${FAMILY_PRIVACY_REQUESTS_CONTENT.pageDescriptionPrefix}${context.family.name}`}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <FamilyPrivacyRequestsExplorer
            familyId={familyId}
            initialRequests={data.requests}
            members={data.members}
          />
        ) : (
          <EmptyState
            title={FAMILY_PRIVACY_REQUESTS_CONTENT.noAccessTitle}
            description={FAMILY_PRIVACY_REQUESTS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {FAMILY_PRIVACY_REQUESTS_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog(
  "/families/[familyId]/privacy-requests",
  FamilyPrivacyRequestsPage,
);
