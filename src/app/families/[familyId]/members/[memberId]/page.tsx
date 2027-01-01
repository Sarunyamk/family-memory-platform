import { VerifiedNotice } from "@/components/motion/verified-notice";
import { ButtonLink } from "@/components/ui/button-link";
import {
  formatCalendarDateKey,
  getDatePartsInTimeZone,
  resolveBirthdayTriggerOnDate,
} from "@/domain/members/birth-date";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemberBirthdayCelebration } from "@/features/members/components/member-birthday-celebration";
import { MemberLifeBookEmpty } from "@/features/members/components/member-life-book-empty";
import { MemberLifeBookSection } from "@/features/members/components/member-life-book-section";
import { MemberProfileBookExperience } from "@/features/members/components/member-profile-book-experience";
import { MemberProfileOverview } from "@/features/members/components/member-profile-overview";
import { MemberRelativesSection } from "@/features/members/components/member-relatives-section";
import { MEMBER_MANAGEMENT_CONTENT } from "@/features/members/constants/member-management-content";
import { loadMemberProfilePageData } from "@/features/members/server/load-member-profile-page-data";
import { buildLifeBookMemoryView } from "@/features/members/utils/build-life-book-memory-view";
import { buildMemberProfileDetailView } from "@/features/members/utils/build-member-profile-detail-view";
import { buildMemberRelativeGroupViews } from "@/features/members/utils/build-member-relative-group-views";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type MemberProfilePageProps = {
  params: Promise<{ familyId: string; memberId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function MemberProfilePage({ params, searchParams }: MemberProfilePageProps) {
  const { familyId, memberId } = await params;
  const resolvedSearchParams = await searchParams;
  const profileNoticeMessage =
    resolvedSearchParams.profileCreated === "1"
      ? MEMBER_MANAGEMENT_CONTENT.profileCreatedNotice
      : resolvedSearchParams.profileSaved === "1"
        ? MEMBER_MANAGEMENT_CONTENT.profileSavedNotice
        : null;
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
  const today = getDatePartsInTimeZone(new Date(), context.family.timezone);
  const birthday = resolveBirthdayTriggerOnDate(
    { lifeStatus: profile.lifeStatus, birthMonth: profile.birthMonth, birthDay: profile.birthDay },
    { month: today.month, day: today.day },
  );
  const birthdayDateKey = formatCalendarDateKey(today);
  const canManageRelationships = context.family.effectiveCapabilities.includes("graph.manage");
  const canManageGeneration = context.family.effectiveCapabilities.includes("graph.manage");
  const canDeleteMember = context.family.effectiveCapabilities.includes("graph.manage");
  const relationshipsHref = canManageRelationships
    ? `/families/${familyId}/members/${memberId}/relationships`
    : null;

  return (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ButtonLink href={`/families/${familyId}/members`} variant="ghost">
              ← กลับรายชื่อสมาชิก
            </ButtonLink>
            {data.canEditProfile ? (
              <ButtonLink
                href={`/families/${familyId}/members/${memberId}/edit`}
                variant="secondary"
              >
                {MEMBER_MANAGEMENT_CONTENT.editProfileCta}
              </ButtonLink>
            ) : null}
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
        {profileNoticeMessage ? (
          <VerifiedNotice
            message={profileNoticeMessage}
            className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5"
          />
        ) : null}
        {birthday.active && birthday.mode ? (
          <MemberBirthdayCelebration
            familyId={familyId}
            memberId={memberId}
            nickname={profile.nickname}
            mode={birthday.mode}
            dateKey={birthdayDateKey}
          />
        ) : null}
        <MemberProfileBookExperience
          overview={
            <MemberProfileOverview
              member={profile}
              familyId={familyId}
              canEditImages={data.canEditProfile}
              canManageGeneration={canManageGeneration}
              canDeleteMember={canDeleteMember}
              custody={data.custody}
              treeRevision={data.treeRevision}
              hasLifeBook={memories.length > 0}
            />
          }
          relatives={
            <MemberRelativesSection
              groups={relatives}
              familyId={familyId}
              manageHref={relationshipsHref}
            />
          }
          lifeBook={
            memories.length === 0 ? (
              <MemberLifeBookEmpty familyId={familyId} />
            ) : (
              <MemberLifeBookSection
                familyId={familyId}
                memories={memories}
                memberName={profile.nickname}
              />
            )
          }
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/members/[memberId]", MemberProfilePage);
