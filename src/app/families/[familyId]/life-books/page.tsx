import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { LifeBookShelf } from "@/features/members/components/life-book-shelf";
import { loadLifeBookShelfPageData } from "@/features/members/server/load-life-book-shelf-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilyLifeBooksPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilyLifeBooksPage({ params }: FamilyLifeBooksPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/life-books`,
  });
  const data = await loadLifeBookShelfPageData({
    actor: context.session.user,
    familyId,
  });

  return (
    <FamilyAppShell activeNav="lifeBooks" viewer={context.viewer} family={context.shellFamily}>
      <LifeBookShelf familyId={familyId} books={data.books} />
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/life-books", FamilyLifeBooksPage);
