import { MemberProfileLoading } from "@/features/members/components/member-profile-loading";
import { UiMemberProfilePreviewLayout } from "@/features/ui-preview/components/ui-member-profile-preview-layout";

export default function MemberProfileLoadingPreviewPage() {
  return (
    <UiMemberProfilePreviewLayout activeState="loading">
      <MemberProfileLoading />
    </UiMemberProfilePreviewLayout>
  );
}
