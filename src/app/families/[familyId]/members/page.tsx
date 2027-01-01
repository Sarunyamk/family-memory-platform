import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { DeletedMembersSection } from "@/features/members/components/deleted-members-section";
import { MemberListExplorer } from "@/features/members/components/member-list-explorer";
import { MEMBER_DELETION_CONTENT } from "@/features/members/constants/member-deletion-content";
import { MEMBER_LIFE_STATUS_FILTER_OPTIONS } from "@/features/members/constants/member-display";
import { MEMBER_MANAGEMENT_CONTENT } from "@/features/members/constants/member-management-content";
import { loadMemberListPageData } from "@/features/members/server/load-member-list-page-data";
import { buildGenerationFilterOptions } from "@/features/members/utils/build-generation-filter-options";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyMembersPageProps = {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function FamilyMembersPage({ params, searchParams }: FamilyMembersPageProps) {
  const { familyId } = await params;
  const resolvedSearchParams = await searchParams;
  const deletedNotice = resolvedSearchParams.memberDeleted === "1";
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/members`,
  });
  const data = await loadMemberListPageData({
    actor: context.session.user,
    familyId,
  });
  const canCreateMember = context.family.effectiveCapabilities.includes("graph.manage");

  return (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-meta font-medium text-primary">สมาชิกครอบครัว</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              สมาชิกในครอบครัว
            </h1>
            <p className="text-body-large text-ink-2">
              ค้นหาและดูรายชื่อสมาชิกใน {context.family.name} พร้อมโปรไฟล์และ Life Book ของแต่ละคน
            </p>
          </div>
          {canCreateMember ? (
            <ButtonLink href={`/families/${familyId}/members/new`} variant="primary">
              {MEMBER_MANAGEMENT_CONTENT.addMemberCta}
            </ButtonLink>
          ) : null}
        </header>
        {deletedNotice ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
          >
            {MEMBER_DELETION_CONTENT.deletedNotice}
          </p>
        ) : null}
        <MemberListExplorer
          key={`members-${data.treeRevision}`}
          familyId={familyId}
          initialMembers={data.list.members}
          initialPageInfo={data.list.pageInfo}
          generationOptions={buildGenerationFilterOptions(data.generations)}
          lifeStatusOptions={MEMBER_LIFE_STATUS_FILTER_OPTIONS}
        />
        <DeletedMembersSection
          familyId={familyId}
          treeRevision={data.treeRevision}
          initialDeletedMembers={data.deletedMembers}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/members", FamilyMembersPage);
