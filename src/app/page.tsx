import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { FamilyHomeView } from "@/features/families/components/family-home-view";
import { HomeActions } from "@/features/home/components/home-actions";
import { HomeHeader } from "@/features/home/components/home-header";
import { HomeStatusCard } from "@/features/home/components/home-status-card";
import { getViewerSession } from "@/server/auth/viewer-session";
import { getPrisma } from "@/server/db/prisma";
import { getViewerContext } from "@/server/families/viewer-context";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getViewerSession();
  const viewer = session ? await getViewerContext({ db: getPrisma(), actor: session.user }) : null;

  return viewer ? (
    <FamilyAppShell activeNav="home" viewer={viewer} family={viewer.families[0]}>
      <FamilyHomeView viewer={viewer} />
    </FamilyAppShell>
  ) : (
    <main className="min-h-dvh px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <HomeHeader />
        <HomeActions />
        <HomeStatusCard />
      </div>
    </main>
  );
}
