import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { BoardsExplorer } from "@/features/boards/components/boards-explorer";
import { BOARDS_CONTENT } from "@/features/boards/constants/boards-content";
import { loadBoardsPageData } from "@/features/boards/server/load-boards-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyBoardsPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyBoardsPage({ params }: FamilyBoardsPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/boards`,
  });
  const data = await loadBoardsPageData({
    actor: context.session.user,
    familyId,
  });
  const canManageAllBoards = context.family.effectiveCapabilities.includes("board.manage_all");

  return (
    <FamilyAppShell activeNav="boards" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <header className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">{BOARDS_CONTENT.eyebrow}</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
            {BOARDS_CONTENT.title}
          </h1>
          <p className="max-w-3xl text-body-large text-ink-2">
            {`${BOARDS_CONTENT.description} · ${context.family.name}`}
          </p>
        </header>
        <BoardsExplorer
          familyId={familyId}
          timezone={context.family.timezone}
          currentUserId={context.session.user.id}
          canManageAllBoards={canManageAllBoards}
          initialItems={data.list.items}
          initialPageInfo={data.list.pageInfo}
          members={data.members}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/boards", FamilyBoardsPage);
