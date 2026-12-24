import { MemberLifeBookError } from "@/features/members/components/member-life-book-error";
import { MemberProfileOverview } from "@/features/members/components/member-profile-overview";
import { MemberRelativesSection } from "@/features/members/components/member-relatives-section";
import {
  PREVIEW_PROFILE_DETAIL,
  PREVIEW_PROFILE_RELATIVE_GROUPS,
} from "@/features/ui-preview/constants/member-profile-preview-content";
import { UiMemberProfilePreviewLayout } from "@/features/ui-preview/components/ui-member-profile-preview-layout";

export default function MemberProfileErrorPreviewPage() {
  return (
    <UiMemberProfilePreviewLayout activeState="error">
      <MemberProfileOverview member={PREVIEW_PROFILE_DETAIL} />
      <MemberRelativesSection groups={PREVIEW_PROFILE_RELATIVE_GROUPS} />
      <MemberLifeBookError />
    </UiMemberProfilePreviewLayout>
  );
}
