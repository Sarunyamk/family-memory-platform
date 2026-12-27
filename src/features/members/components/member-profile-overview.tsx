import type { MemberCustodyData, MemberProfileDetailView } from "../types";
import { MemberCustodyManager } from "./member-custody-manager";
import { MemberDeleteSection } from "./member-delete-section";
import { MemberGenerationManager } from "./member-generation-manager";
import { MemberImageManager } from "./member-image-manager";
import { MemberProfileFactsCard } from "./member-profile-facts-card";
import { MemberProfileHeaderCard } from "./member-profile-header-card";
import { MemberProfileSharedCard } from "./member-profile-shared-card";

export type MemberProfileOverviewProps = {
  member: MemberProfileDetailView;
  familyId: string;
  canEditImages: boolean;
  canManageGeneration: boolean;
  canDeleteMember: boolean;
  custody: MemberCustodyData | null;
  treeRevision: number;
  hasLifeBook?: boolean;
};

export function MemberProfileOverview({
  member,
  familyId,
  canEditImages,
  canManageGeneration,
  canDeleteMember,
  custody,
  treeRevision,
  hasLifeBook = false,
}: MemberProfileOverviewProps) {
  return (
    <section aria-labelledby="member-profile-overview-heading" className="flex flex-col gap-4">
      <h2
        id="member-profile-overview-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        ข้อมูลสมาชิก
      </h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <MemberProfileSharedCard familyId={familyId} memberId={member.memberId}>
          <MemberProfileHeaderCard member={member} familyId={familyId} hasLifeBook={hasLifeBook} />
        </MemberProfileSharedCard>
        <MemberProfileFactsCard member={member} />
      </div>
      {canEditImages ? (
        <MemberImageManager
          familyId={familyId}
          memberId={member.memberId}
          memberName={member.nickname}
          initial={member.initial}
          profileRevision={member.profileRevision}
          portraitMediaId={member.portraitMediaId}
          cardImageMediaId={member.cardImageMediaId}
        />
      ) : null}
      {canManageGeneration ? (
        <MemberGenerationManager
          familyId={familyId}
          memberId={member.memberId}
          treeRevision={treeRevision}
          effectiveGeneration={member.effectiveGeneration}
          computedGeneration={member.computedGeneration}
          hasOverride={member.hasOverride}
          generationConflict={member.generationConflict}
        />
      ) : null}
      {custody ? (
        <MemberCustodyManager familyId={familyId} memberId={member.memberId} custody={custody} />
      ) : null}
      {canDeleteMember ? (
        <MemberDeleteSection
          familyId={familyId}
          memberId={member.memberId}
          memberNickname={member.nickname}
          treeRevision={treeRevision}
        />
      ) : null}
    </section>
  );
}
