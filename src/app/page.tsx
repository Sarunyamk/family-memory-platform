import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { FamilyHomeView } from "@/features/families/components/family-home-view";
import { HomeActions } from "@/features/home/components/home-actions";
import { HomeHeader } from "@/features/home/components/home-header";
import { HomeScrollStory } from "@/features/home/components/home-scroll-story";
import { HomeStatusCard } from "@/features/home/components/home-status-card";
import { HomeStory } from "@/features/home/components/home-story";
import { getViewerSession } from "@/server/auth/viewer-session";
import { getPrisma } from "@/server/db/prisma";
import { getViewerContext } from "@/server/families/viewer-context";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function HomePage() {
  const session = await getViewerSession();
  const viewer = session ? await getViewerContext({ db: getPrisma(), actor: session.user }) : null;

  return viewer ? (
    <FamilyAppShell activeNav="home" viewer={viewer} family={viewer.families[0]}>
      <FamilyHomeView viewer={viewer} />
    </FamilyAppShell>
  ) : (
    <main className="min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 sm:gap-8">
        <ScrollReveal>
          <HomeHeader />
        </ScrollReveal>
        <ScrollReveal delay={0.06}>
          <HomeStory />
        </ScrollReveal>
        <ScrollReveal delay={0.08}>
          <HomeScrollStory />
        </ScrollReveal>
        <ScrollReveal delay={0.1}>
          <HomeActions />
        </ScrollReveal>
        <ScrollReveal delay={0.14}>
          <HomeStatusCard />
        </ScrollReveal>
      </div>
    </main>
  );
}

export default withPageAccessLog("/", HomePage);
