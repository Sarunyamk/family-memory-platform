import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemberRelationshipsManager } from "@/features/members/components/member-relationship-manager";
import { MemberSiblingOrderManager } from "@/features/members/components/member-sibling-order-manager";
import { MEMBER_RELATIONSHIP_CONTENT } from "@/features/members/constants/member-relationship-content";
import { loadMemberRelationshipsPageData } from "@/features/members/server/load-member-relationships-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type MemberRelationshipsPageProps = {
  params: Promise<{ familyId: string; memberId: string }>;
};

async function MemberRelationshipsPage({ params }: MemberRelationshipsPageProps) {
  const { familyId, memberId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/members/${memberId}/relationships`,
  });
  const data = await loadMemberRelationshipsPageData({
    actor: context.session.user,
    familyId,
    memberId,
  });
  const content = MEMBER_RELATIONSHIP_CONTENT;

  return (
    <FamilyAppShell activeNav="members" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/members/${memberId}`} variant="ghost">
              {content.backToProfile}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-1">
            <p className="text-meta font-medium text-primary">{content.pageEyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {content.pageTitle}
            </h1>
            <p className="text-body-large text-ink-2">
              {`${content.pageDescriptionPrefix}${data.member.nickname}${content.pageDescriptionSuffix}`}
            </p>
          </header>
        </div>
        <MemberRelationshipsManager
          familyId={familyId}
          memberId={memberId}
          memberNickname={data.member.nickname}
          timeZone={context.family.timezone}
          treeRevision={data.treeRevision}
          candidates={data.candidates}
          couples={data.couples}
          relationships={data.relationships}
          deletedRelationships={data.deletedRelationships}
          canRestore={data.canRestore}
        />
        <MemberSiblingOrderManager
          familyId={familyId}
          memberId={memberId}
          treeRevision={data.treeRevision}
          groups={data.siblingGroups}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog(
  "/families/[familyId]/members/[memberId]/relationships",
  MemberRelationshipsPage,
);
