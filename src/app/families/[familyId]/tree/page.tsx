import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { FamilyTreeExperience } from "@/features/tree/components/family-tree-experience";
import { TreeBranchSwitcher } from "@/features/tree/components/tree-branch-switcher";
import { TreePdfExportPanel } from "@/features/tree/components/tree-pdf-export-panel";
import { TREE_CONTENT } from "@/features/tree/constants/tree-content";
import { loadTreePageData } from "@/features/tree/server/load-tree-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyTreePageProps = {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<{ group?: string | string[] }>;
};

async function FamilyTreePage({ params, searchParams }: FamilyTreePageProps) {
  const { familyId } = await params;
  const query = await searchParams;
  const requestedGroup =
    typeof query.group === "string" && query.group.trim().length > 0 ? query.group.trim() : null;
  const nextPath = `/families/${familyId}/tree${
    requestedGroup ? `?group=${encodeURIComponent(requestedGroup)}` : ""
  }`;
  const context = await loadFamilyPageContext({ familyId, nextPath });
  const data = await loadTreePageData({
    actor: context.session.user,
    familyId,
    groupId: requestedGroup,
    canManageFamilyRoot: context.family.effectiveCapabilities.includes("tree.root.manage"),
  });
  const generationValues = [
    ...new Set(
      [...data.tree.members, ...data.outsideMembers].map((member) => member.effectiveGeneration),
    ),
  ].sort((left, right) => left - right);

  return (
    <FamilyAppShell activeNav="tree" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <header className="flex flex-col gap-1.5 sm:gap-2">
          <p className="text-meta font-medium text-primary">{TREE_CONTENT.pageEyebrow}</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
            {TREE_CONTENT.pageTitle}
          </h1>
          <p className="hidden text-body-large text-ink-2 sm:block">
            {TREE_CONTENT.pageDescriptionPrefix} {context.family.name}{" "}
            {TREE_CONTENT.pageDescriptionSuffix}
          </p>
          {data.activeGroupName ? (
            <p className="text-label font-medium text-primary">
              {TREE_CONTENT.branchGroupSummaryPrefix} {data.activeGroupName}
            </p>
          ) : null}
          <ul
            aria-label="สรุปผังครอบครัว"
            className="flex flex-wrap items-center gap-1.5 pt-1 text-meta text-ink-2"
          >
            <li className="rounded-pill border border-gold-soft bg-surface px-2.5 py-0.5">
              {data.tree.summary.visibleMemberCount} สมาชิกในสาขา
            </li>
            <li className="rounded-pill border border-gold-soft bg-surface px-2.5 py-0.5">
              {data.tree.summary.generationCount} รุ่น
            </li>
            <li className="rounded-pill border border-gold-soft bg-surface px-2.5 py-0.5">
              ทั้งหมด {data.tree.summary.activeMemberCount} คน
            </li>
          </ul>
        </header>
        <TreeBranchSwitcher
          familyId={familyId}
          options={data.branchOptions}
          activeGroupId={data.activeGroupId}
        />
        <TreePdfExportPanel
          familyId={familyId}
          activeGroupId={data.activeGroupId}
          activeGroupName={data.activeGroupName}
          generationValues={generationValues}
          branchRootConfigured={data.tree.context.rootState === "configured"}
        />
        <FamilyTreeExperience
          familyId={familyId}
          tree={data.tree}
          outsideMembers={data.outsideMembers}
          rootCandidates={data.rootCandidates}
          canManageRoot={data.canManageRoot}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/tree", FamilyTreePage);
