import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemberLifeBookEmpty } from "@/features/members/components/member-life-book-empty";
import { MemberLifeBookSection } from "@/features/members/components/member-life-book-section";
import { MemberProfileBookExperience } from "@/features/members/components/member-profile-book-experience";
import { MemberProfileOverview } from "@/features/members/components/member-profile-overview";
import { MemberRelativesSection } from "@/features/members/components/member-relatives-section";
import { loadMemberProfilePageData } from "@/features/members/server/load-member-profile-page-data";
import { buildLifeBookMemoryView } from "@/features/members/utils/build-life-book-memory-view";
import { buildMemberProfileDetailView } from "@/features/members/utils/build-member-profile-detail-view";
import { buildMemberRelativeGroupViews } from "@/features/members/utils/build-member-relative-group-views";

export const dynamic = "force-dynamic";

type MemberProfilePageProps = {
  params: Promise<{ familyId: string; memberId: string }>;
};

export default async function MemberProfilePage({ params }: MemberProfilePageProps) {
  const { familyId, memberId } = await params;
  const nextPath = `/families/${familyId}/members/${memberId}`;
  const context = await loadFamilyPageContext({ familyId, nextPath });
  const data = await loadMemberProfilePageData({
    actor: context.session.user,
    familyId,
    memberId,
  });
  const profile = buildMemberProfileDetailView(data.lifeBook.member);
  const relatives = buildMemberRelativeGroupViews(data.relatives);
  const memories = data.lifeBook.memories.map(buildLifeBookMemoryView);

  return (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/members`} variant="ghost">
              ← กลับรายชื่อสมาชิก
            </ButtonLink>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-meta font-medium text-primary">โปรไฟล์สมาชิก</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              โปรไฟล์สมาชิก
            </h1>
            <p className="text-body-large text-ink-2">
              ข้อมูลส่วนตัว ครอบครัว และ Life Book ของสมาชิกในครอบครัว
            </p>
          </div>
        </div>
        <MemberProfileBookExperience
          overview={
            <MemberProfileOverview
              member={profile}
              familyId={familyId}
              canEditImages={data.canEditProfile}
            />
          }
          relatives={<MemberRelativesSection groups={relatives} familyId={familyId} />}
          lifeBook={
            memories.length === 0 ? (
              <MemberLifeBookEmpty familyId={familyId} />
            ) : (
              <MemberLifeBookSection memories={memories} />
            )
          }
        />
      </div>
    </FamilyAppShell>
  );
}
