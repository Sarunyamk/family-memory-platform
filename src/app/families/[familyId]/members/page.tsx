import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemberListExplorer } from "@/features/members/components/member-list-explorer";
import { MEMBER_LIFE_STATUS_FILTER_OPTIONS } from "@/features/members/constants/member-display";
import { loadMemberListPageData } from "@/features/members/server/load-member-list-page-data";
import { buildGenerationFilterOptions } from "@/features/members/utils/build-generation-filter-options";

export const dynamic = "force-dynamic";

type FamilyMembersPageProps = {
  params: Promise<{ familyId: string }>;
};

export default async function FamilyMembersPage({ params }: FamilyMembersPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/members`,
  });
  const data = await loadMemberListPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <header className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">สมาชิกครอบครัว</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
            สมาชิกในครอบครัว
          </h1>
          <p className="text-body-large text-ink-2">
            ค้นหาและดูรายชื่อสมาชิกใน {context.family.name} พร้อมโปรไฟล์และ Life Book ของแต่ละคน
          </p>
        </header>
        <MemberListExplorer
          familyId={familyId}
          initialMembers={data.list.members}
          initialPageInfo={data.list.pageInfo}
          generationOptions={buildGenerationFilterOptions(data.generations)}
          lifeStatusOptions={MEMBER_LIFE_STATUS_FILTER_OPTIONS}
        />
      </div>
    </FamilyAppShell>
  );
}
