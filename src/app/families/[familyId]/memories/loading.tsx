import { MEMORIES_CONTENT } from "@/features/memories/constants/memories-content";

export default function FamilyMemoriesLoading() {
  return (
    <div className="min-h-dvh px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">{MEMORIES_CONTENT.eyebrow}</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground">
            {MEMORIES_CONTENT.title}
          </h1>
        </div>
        <div aria-hidden="true" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-[20px] border border-border bg-surface/80"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
