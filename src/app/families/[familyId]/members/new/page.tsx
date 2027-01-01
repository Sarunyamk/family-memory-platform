import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemberProfileForm } from "@/features/members/components/member-profile-form";
import { MEMBER_MANAGEMENT_CONTENT } from "@/features/members/constants/member-management-content";
import { loadMemberCreatePageData } from "@/features/members/server/load-member-create-page-data";
import { EMPTY_MEMBER_PROFILE_FORM_VALUES } from "@/features/members/utils/member-profile-form";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyMemberCreatePageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyMemberCreatePage({ params }: FamilyMemberCreatePageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/members/new`,
  });
  const data = await loadMemberCreatePageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/members`} variant="ghost">
              {MEMBER_MANAGEMENT_CONTENT.backToMembers}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-1">
            <p className="text-meta font-medium text-primary">
              {MEMBER_MANAGEMENT_CONTENT.createEyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {MEMBER_MANAGEMENT_CONTENT.createTitle}
            </h1>
            <p className="text-body-large text-ink-2">
              {MEMBER_MANAGEMENT_CONTENT.createDescription}
            </p>
          </header>
        </div>
        <MemberProfileForm
          mode="create"
          familyId={familyId}
          viewerUserId={context.session.user.id}
          initialValues={{ ...EMPTY_MEMBER_PROFILE_FORM_VALUES }}
          backHref={`/families/${familyId}/members`}
          relationshipCandidates={data.relationshipCandidates}
          relationshipCouples={data.couples}
          canUploadProfileImages={data.canUploadProfileImages}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/members/new", FamilyMemberCreatePage);
