import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { QuotaExplorer } from "@/features/quotas/components/quota-explorer";
import { QUOTA_CONTENT } from "@/features/quotas/constants/quotas-content";
import { loadFamilyQuotasPageData } from "@/features/quotas/server/load-family-quotas-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyQuotasPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyQuotasPage({ params }: FamilyQuotasPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/quotas`,
  });
  const data = await loadFamilyQuotasPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {QUOTA_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{QUOTA_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {QUOTA_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${QUOTA_CONTENT.description} · ${context.family.name}`}
            </p>
          </header>
        </div>
        <QuotaExplorer
          familyId={familyId}
          actorId={context.session.user.id}
          isSuperAdmin={data.isSuperAdmin}
          canRequestStorage={data.canRequestStorage}
          canManage={data.canManage}
          initialOwnQuotas={data.ownQuotas}
          initialOwnRequests={data.ownRequests}
          initialManagerRequests={data.managerRequests}
          storage={data.storage}
          storageRequests={data.storageRequests}
          members={data.members}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/quotas", FamilyQuotasPage);
