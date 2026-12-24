import { HomeActions } from "@/features/home/components/home-actions";
import { HomeHeader } from "@/features/home/components/home-header";
import { HomeStatusCard } from "@/features/home/components/home-status-card";

export default function HomePage() {
  return (
    <main className="min-h-dvh px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <HomeHeader />
        <HomeActions />
        <HomeStatusCard />
      </div>
    </main>
  );
}
