import { MemberListSkeleton } from "@/features/members/components/member-list-skeleton";
import { UiMembersPreviewLayout } from "@/features/ui-preview/components/ui-members-preview-layout";

export default function MembersLoadingPreviewPage() {
  return (
    <UiMembersPreviewLayout activeState="loading">
      <MemberListSkeleton />
    </UiMembersPreviewLayout>
  );
}
