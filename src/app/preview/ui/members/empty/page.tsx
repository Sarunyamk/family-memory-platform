import { MemberListEmpty } from "@/features/members/components/member-list-empty";
import { UiMembersPreviewLayout } from "@/features/ui-preview/components/ui-members-preview-layout";

export default function MembersEmptyPreviewPage() {
  return (
    <UiMembersPreviewLayout activeState="empty">
      <MemberListEmpty />
    </UiMembersPreviewLayout>
  );
}
