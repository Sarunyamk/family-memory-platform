import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemoriesExplorer } from "@/features/memories/components/memories-explorer";
import { MEMORIES_CONTENT } from "@/features/memories/constants/memories-content";
import { loadMemoriesPageData } from "@/features/memories/server/load-memories-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyMemoriesPageProps = {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function FamilyMemoriesPage({ params, searchParams }: FamilyMemoriesPageProps) {
  const { familyId } = await params;
  const resolvedSearchParams = await searchParams;
  const deletedNotice = resolvedSearchParams.memoryDeleted === "1";
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/memories`,
  });
  const data = await loadMemoriesPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav="stories" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-meta font-medium text-primary">{MEMORIES_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {MEMORIES_CONTENT.title}
            </h1>
            <p className="text-body-large text-ink-2">
              {`${MEMORIES_CONTENT.description} · ${context.family.name}`}
            </p>
          </div>
          <ButtonLink href={`/families/${familyId}/memories/new`} variant="primary">
            {MEMORIES_CONTENT.createCta}
          </ButtonLink>
        </header>
        {deletedNotice ? (
          <p
            role="status"
            className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
          >
            {MEMORIES_CONTENT.listDeletedNotice}
          </p>
        ) : null}
        <MemoriesExplorer
          familyId={familyId}
          initialItems={data.list.items}
          initialPageInfo={data.list.pageInfo}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/memories", FamilyMemoriesPage);
