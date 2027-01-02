import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { FamilyAuditExplorer } from "@/features/audit/components/family-audit-explorer";
import { FAMILY_AUDIT_CONTENT } from "@/features/audit/constants/audit-content";
import { loadFamilyAuditPageData } from "@/features/audit/server/load-family-audit-page-data";
import { redirectIfInvalidAuditFilters } from "@/features/audit/server/redirect-if-invalid-audit-filters";
import { parseAuditFilterSearchParams } from "@/features/audit/utils/parse-audit-filter-search-params";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyAuditPageProps = {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function FamilyAuditPage({ params, searchParams }: FamilyAuditPageProps) {
  const { familyId } = await params;
  const auditPath = `/families/${familyId}/audit`;
  const resolvedSearchParams = await searchParams;
  const context = await loadFamilyPageContext({ familyId, nextPath: auditPath });
  const parsedFilters = parseAuditFilterSearchParams(resolvedSearchParams, {
    allowFamilyId: false,
    timeZone: context.family.timezone,
  });
  redirectIfInvalidAuditFilters(parsedFilters.invalid, auditPath);
  const initialFilters = parsedFilters.filters;
  const data = await loadFamilyAuditPageData({
    actor: context.session.user,
    familyId,
    filters: initialFilters,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/account" variant="ghost">
              {FAMILY_AUDIT_CONTENT.backToAccountLabel}
            </ButtonLink>
            {data.canView ? (
              <ButtonLink href={`/families/${familyId}/settings`} variant="ghost">
                {FAMILY_AUDIT_CONTENT.settingsLinkLabel}
              </ButtonLink>
            ) : null}
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{FAMILY_AUDIT_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {FAMILY_AUDIT_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${FAMILY_AUDIT_CONTENT.descriptionPrefix} ${context.family.name} · ${FAMILY_AUDIT_CONTENT.descriptionSuffix}`}
            </p>
          </header>
        </div>
        {data.canView ? (
          <FamilyAuditExplorer
            familyId={familyId}
            timeZone={context.family.timezone}
            initialEvents={data.events}
            initialPageInfo={data.pageInfo}
            initialFilters={initialFilters}
          />
        ) : (
          <EmptyState
            title={FAMILY_AUDIT_CONTENT.noAccessTitle}
            description={FAMILY_AUDIT_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {FAMILY_AUDIT_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/audit", FamilyAuditPage);
