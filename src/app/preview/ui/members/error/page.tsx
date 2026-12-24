import { MemberListError } from "@/features/members/components/member-list-error";
import { UiMembersPreviewLayout } from "@/features/ui-preview/components/ui-members-preview-layout";

export default function MembersErrorPreviewPage() {
  return (
    <UiMembersPreviewLayout activeState="error">
      <MemberListError />
    </UiMembersPreviewLayout>
  );
}
