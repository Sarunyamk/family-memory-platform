import { MemberLifeBookEmpty } from "@/features/members/components/member-life-book-empty";
import { MemberProfileOverview } from "@/features/members/components/member-profile-overview";
import { MemberRelativesSection } from "@/features/members/components/member-relatives-section";
import {
  PREVIEW_PROFILE_DETAIL,
  PREVIEW_PROFILE_RELATIVE_GROUPS,
} from "@/features/ui-preview/constants/member-profile-preview-content";
import { UiMemberProfilePreviewLayout } from "@/features/ui-preview/components/ui-member-profile-preview-layout";

export default function MemberProfileEmptyLifeBookPreviewPage() {
  return (
    <UiMemberProfilePreviewLayout activeState="empty-life-book">
      <MemberProfileOverview member={PREVIEW_PROFILE_DETAIL} />
      <MemberRelativesSection groups={PREVIEW_PROFILE_RELATIVE_GROUPS} />
      <MemberLifeBookEmpty />
    </UiMemberProfilePreviewLayout>
  );
}
