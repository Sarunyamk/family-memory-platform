import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminAccountsExplorer } from "@/features/admin/components/admin-accounts-explorer";
import { ADMIN_ACCOUNTS_CONTENT } from "@/features/admin/constants/admin-accounts-content";
import { loadAdminAccountsPageData } from "@/features/admin/server/load-admin-accounts-page-data";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AdminAccountsPage() {
  const { session, viewer } = await loadViewerPageContext("/admin/accounts");
  const data = await loadAdminAccountsPageData({ actor: session.user });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/account" variant="ghost">
              {ADMIN_ACCOUNTS_CONTENT.backToAccountLabel}
            </ButtonLink>
            <ButtonLink href="/admin/storage" variant="secondary">
              {ADMIN_ACCOUNTS_CONTENT.storageLinkLabel}
            </ButtonLink>
            <ButtonLink href="/admin/privacy-requests" variant="secondary">
              {ADMIN_ACCOUNTS_CONTENT.privacyRequestsLinkLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{ADMIN_ACCOUNTS_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {ADMIN_ACCOUNTS_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {ADMIN_ACCOUNTS_CONTENT.description}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <AdminAccountsExplorer
            initialUsers={data.users}
            initialInvitations={data.invitations}
            initialRecoveries={data.recoveries}
            families={data.families}
          />
        ) : (
          <EmptyState
            title={ADMIN_ACCOUNTS_CONTENT.noAccessTitle}
            description={ADMIN_ACCOUNTS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {ADMIN_ACCOUNTS_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/admin/accounts", AdminAccountsPage);
