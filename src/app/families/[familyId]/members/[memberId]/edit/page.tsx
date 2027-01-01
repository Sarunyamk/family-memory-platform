import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemberProfileForm } from "@/features/members/components/member-profile-form";
import { MEMBER_MANAGEMENT_CONTENT } from "@/features/members/constants/member-management-content";
import { loadMemberEditPageData } from "@/features/members/server/load-member-edit-page-data";
import { memberProfileToFormValues } from "@/features/members/utils/member-profile-form";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyMemberEditPageProps = {
  params: Promise<{ familyId: string; memberId: string }>;
};

async function FamilyMemberEditPage({ params }: FamilyMemberEditPageProps) {
  const { familyId, memberId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/members/${memberId}/edit`,
  });
  const data = await loadMemberEditPageData({
    actor: context.session.user,
    familyId,
    memberId,
  });

  return data.canEditProfile ? (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/members/${memberId}`} variant="ghost">
              {MEMBER_MANAGEMENT_CONTENT.backToProfile}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-1">
            <p className="text-meta font-medium text-primary">
              {MEMBER_MANAGEMENT_CONTENT.editEyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {MEMBER_MANAGEMENT_CONTENT.editTitle}
            </h1>
            <p className="text-body-large text-ink-2">
              {MEMBER_MANAGEMENT_CONTENT.editDescription}
            </p>
          </header>
        </div>
        <MemberProfileForm
          mode="edit"
          familyId={familyId}
          memberId={memberId}
          viewerUserId={context.session.user.id}
          initialValues={memberProfileToFormValues(data.member)}
          profileRevision={data.member.profileRevision}
          backHref={`/families/${familyId}/members/${memberId}`}
        />
      </div>
    </FamilyAppShell>
  ) : (
    notFound()
  );
}

export default withPageAccessLog(
  "/families/[familyId]/members/[memberId]/edit",
  FamilyMemberEditPage,
);
