import { MEDIA_LIBRARY_CONTENT } from "@/features/media/constants/media-library-content";

export default function FamilyMediaLoading() {
  return (
    <div className="min-h-dvh px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">{MEDIA_LIBRARY_CONTENT.eyebrow}</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground">
            {MEDIA_LIBRARY_CONTENT.title}
          </h1>
        </div>
        <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-[20px] border border-border bg-surface/80"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
