import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminStorageExplorer } from "@/features/admin/components/admin-storage-explorer";
import { ADMIN_STORAGE_CONTENT } from "@/features/admin/constants/admin-storage-content";
import { loadAdminStoragePageData } from "@/features/admin/server/load-admin-storage-page-data";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AdminStoragePage() {
  const { session, viewer } = await loadViewerPageContext("/admin/storage");
  const data = await loadAdminStoragePageData({ actor: session.user });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/account" variant="ghost">
              {ADMIN_STORAGE_CONTENT.backToAccountLabel}
            </ButtonLink>
            <ButtonLink href="/admin/accounts" variant="secondary">
              {ADMIN_STORAGE_CONTENT.accountsLinkLabel}
            </ButtonLink>
            <ButtonLink href="/admin/privacy-requests" variant="secondary">
              {ADMIN_STORAGE_CONTENT.privacyRequestsLinkLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{ADMIN_STORAGE_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {ADMIN_STORAGE_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {ADMIN_STORAGE_CONTENT.description}
            </p>
          </header>
        </div>
        {data.canAccess ? (
          <AdminStorageExplorer initialOverview={data.overview} />
        ) : (
          <EmptyState
            title={ADMIN_STORAGE_CONTENT.noAccessTitle}
            description={ADMIN_STORAGE_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {ADMIN_STORAGE_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/admin/storage", AdminStoragePage);
