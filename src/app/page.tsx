import { HomeActions } from "@/features/home/components/home-actions";
import { HomeHeader } from "@/features/home/components/home-header";
import { HomeStatusCard } from "@/features/home/components/home-status-card";
import { HomeViewerCard } from "@/features/home/components/home-viewer-card";
import { getViewerSession } from "@/server/auth/viewer-session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getViewerSession();
  const username = session?.user.username ?? session?.user.name ?? "";

  return (
    <main className="min-h-dvh px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <HomeHeader />
        {session ? (
          <HomeViewerCard username={username} displayName={session.user.name} />
        ) : (
          <HomeActions />
        )}
        {session ? null : <HomeStatusCard />}
      </div>
    </main>
  );
}
