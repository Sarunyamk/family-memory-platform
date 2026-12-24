import { MemberListPermission } from "@/features/members/components/member-list-permission";
import { UiMembersPreviewLayout } from "@/features/ui-preview/components/ui-members-preview-layout";

export default function MembersPermissionPreviewPage() {
  return (
    <UiMembersPreviewLayout activeState="no-permission">
      <MemberListPermission />
    </UiMembersPreviewLayout>
  );
}
