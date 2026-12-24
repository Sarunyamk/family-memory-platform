import { MemberListExplorer } from "@/features/members/components/member-list-explorer";
import {
  PREVIEW_GENERATION_FILTER_OPTIONS,
  PREVIEW_LIFE_STATUS_FILTER_OPTIONS,
  PREVIEW_MEMBER_CARDS,
} from "@/features/ui-preview/constants/members-preview-content";
import { UiMembersPreviewLayout } from "@/features/ui-preview/components/ui-members-preview-layout";

export default function MembersPreviewPage() {
  return (
    <UiMembersPreviewLayout activeState="list">
      <MemberListExplorer
        cards={PREVIEW_MEMBER_CARDS}
        generationOptions={PREVIEW_GENERATION_FILTER_OPTIONS}
        lifeStatusOptions={PREVIEW_LIFE_STATUS_FILTER_OPTIONS}
      />
    </UiMembersPreviewLayout>
  );
}
