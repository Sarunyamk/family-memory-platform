import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminPrivacyRequestsExplorer } from "@/features/admin/components/admin-privacy-requests-explorer";
import { ADMIN_PRIVACY_REQUESTS_CONTENT } from "@/features/admin/constants/admin-privacy-requests-content";
import { loadAdminPrivacyRequestsPageData } from "@/features/admin/server/load-admin-privacy-requests-page-data";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AdminPrivacyRequestsPage() {
  const { session, viewer } = await loadViewerPageContext("/admin/privacy-requests");
  const data = await loadAdminPrivacyRequestsPageData({ actor: session.user });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/account" variant="ghost">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.backToAccountLabel}
            </ButtonLink>
            <ButtonLink href="/admin/accounts" variant="secondary">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.accountsLinkLabel}
            </ButtonLink>
            <ButtonLink href="/admin/storage" variant="secondary">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.storageLinkLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.eyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.description}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <AdminPrivacyRequestsExplorer
            initialRequests={data.requests}
            initialPageInfo={data.pageInfo}
          />
        ) : (
          <EmptyState
            title={ADMIN_PRIVACY_REQUESTS_CONTENT.noAccessTitle}
            description={ADMIN_PRIVACY_REQUESTS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {ADMIN_PRIVACY_REQUESTS_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/admin/privacy-requests", AdminPrivacyRequestsPage);
