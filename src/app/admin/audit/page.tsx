import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminAuditExplorer } from "@/features/audit/components/admin-audit-explorer";
import {
  ADMIN_AUDIT_CONTENT,
  ADMIN_AUDIT_TIME_ZONE,
} from "@/features/audit/constants/audit-content";
import { loadAdminAuditPageData } from "@/features/audit/server/load-admin-audit-page-data";
import { redirectIfInvalidAuditFilters } from "@/features/audit/server/redirect-if-invalid-audit-filters";
import { parseAuditFilterSearchParams } from "@/features/audit/utils/parse-audit-filter-search-params";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type AdminAuditPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function AdminAuditPage({ searchParams }: AdminAuditPageProps) {
  const auditPath = "/admin/audit";
  const resolvedSearchParams = await searchParams;
  const { session, viewer } = await loadViewerPageContext(auditPath);
  const parsedFilters = parseAuditFilterSearchParams(resolvedSearchParams, {
    allowFamilyId: true,
    timeZone: ADMIN_AUDIT_TIME_ZONE,
  });
  redirectIfInvalidAuditFilters(parsedFilters.invalid, auditPath);
  const initialFilters = parsedFilters.filters;
  const data = await loadAdminAuditPageData({ actor: session.user, filters: initialFilters });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/account" variant="ghost">
              {ADMIN_AUDIT_CONTENT.backToAccountLabel}
            </ButtonLink>
            <ButtonLink href="/admin/accounts" variant="secondary">
              {ADMIN_AUDIT_CONTENT.accountsLinkLabel}
            </ButtonLink>
            <ButtonLink href="/admin/storage" variant="secondary">
              {ADMIN_AUDIT_CONTENT.storageLinkLabel}
            </ButtonLink>
            <ButtonLink href="/admin/privacy-requests" variant="secondary">
              {ADMIN_AUDIT_CONTENT.privacyRequestsLinkLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{ADMIN_AUDIT_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {ADMIN_AUDIT_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {ADMIN_AUDIT_CONTENT.description}
            </p>
          </header>
        </div>
        {data.canView ? (
          <AdminAuditExplorer
            initialEvents={data.events}
            initialPageInfo={data.pageInfo}
            initialFilters={initialFilters}
          />
        ) : (
          <EmptyState
            title={ADMIN_AUDIT_CONTENT.noAccessTitle}
            description={ADMIN_AUDIT_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {ADMIN_AUDIT_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/admin/audit", AdminAuditPage);
