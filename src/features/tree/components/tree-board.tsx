import type {
  FamilyTreeData,
  TreeBranchFoldControl,
  TreeFocusRequest,
  TreeFoldMotionDescriptor,
  TreeMemberArrivalEvent,
} from "../types";
import { TreeCanvas } from "./tree-canvas";
import { TreeMemberDetail } from "./tree-member-detail";

export type TreeBoardProps = {
  familyId: string;
  tree: FamilyTreeData;
  visibleTree: FamilyTreeData;
  selectedMemberId: string | null;
  focusRequest: TreeFocusRequest | null;
  foldBadges: Readonly<Record<string, number>>;
  foldFitNonce: number;
  foldMotion: TreeFoldMotionDescriptor | null;
  memberArrival?: TreeMemberArrivalEvent | null;
  livingArrival?: TreeMemberArrivalEvent | null;
  growthReplayNonce?: number;
  foldControls: readonly TreeBranchFoldControl[];
  onToggleFold: (branchKey: string) => void;
  onSelectMember: (memberId: string) => void;
  onCloseDetail: () => void;
};

export function TreeBoard({
  familyId,
  tree,
  visibleTree,
  selectedMemberId,
  focusRequest,
  foldBadges,
  foldFitNonce,
  foldMotion,
  memberArrival = null,
  livingArrival = null,
  growthReplayNonce = 0,
  foldControls,
  onToggleFold,
  onSelectMember,
  onCloseDetail,
}: TreeBoardProps) {
  return (
    <div className="flex flex-col gap-4">
      <TreeCanvas
        tree={visibleTree}
        selectedMemberId={selectedMemberId}
        focusRequest={focusRequest}
        foldBadgeByMemberId={foldBadges}
        foldFitNonce={foldFitNonce}
        foldMotion={foldMotion}
        memberArrival={memberArrival}
        livingArrival={livingArrival}
        growthReplayNonce={growthReplayNonce}
        onSelectMember={onSelectMember}
      />
      <TreeMemberDetail
        key={selectedMemberId ?? "none"}
        familyId={familyId}
        tree={tree}
        selectedMemberId={selectedMemberId}
        foldControls={foldControls}
        onToggleFold={onToggleFold}
        onClose={onCloseDetail}
      />
    </div>
  );
}
