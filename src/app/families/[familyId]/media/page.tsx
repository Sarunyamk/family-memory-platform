import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MediaLibraryExplorer } from "@/features/media/components/media-library-explorer";
import { MEDIA_LIBRARY_CONTENT } from "@/features/media/constants/media-library-content";
import { loadMediaLibraryPageData } from "@/features/media/server/load-media-library-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyMediaPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyMediaPage({ params }: FamilyMediaPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/media`,
  });
  const data = await loadMediaLibraryPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href={`/families/${familyId}/members`} variant="ghost">
              {MEDIA_LIBRARY_CONTENT.backToMembers}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{MEDIA_LIBRARY_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {MEDIA_LIBRARY_CONTENT.title}
            </h1>
            <p className="text-body-large text-ink-2">{MEDIA_LIBRARY_CONTENT.description}</p>
          </header>
        </div>
        <MediaLibraryExplorer
          familyId={familyId}
          initialItems={data.list.items}
          initialPageInfo={data.list.pageInfo}
          members={data.members}
        />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/media", FamilyMediaPage);
