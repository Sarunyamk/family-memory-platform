import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MemoryCreateForm } from "@/features/memories/components/memory-create-form";
import { MEMORIES_CONTENT } from "@/features/memories/constants/memories-content";
import { getPrisma } from "@/server/db/prisma";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyMemoryCreatePageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyMemoryCreatePage({ params }: FamilyMemoryCreatePageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/memories/new`,
  });
  const groups = await getPrisma().group.findMany({
    where: { familyId },
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });

  return (
    <FamilyAppShell activeNav="stories" viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/memories`} variant="ghost">
              {MEMORIES_CONTENT.createBackToList}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-1">
            <p className="text-meta font-medium text-primary">{MEMORIES_CONTENT.createEyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {MEMORIES_CONTENT.createTitle}
            </h1>
            <p className="text-body-large text-ink-2">{MEMORIES_CONTENT.createDescription}</p>
          </header>
        </div>
        <MemoryCreateForm
          familyId={familyId}
          groups={groups.map((group) => ({ groupId: group.id, name: group.name }))}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/memories/new", FamilyMemoryCreatePage);
