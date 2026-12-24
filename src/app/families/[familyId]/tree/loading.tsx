import { TreePageSkeleton } from "@/features/tree/components/tree-page-skeleton";

export default function FamilyTreeLoading() {
  return (
    <div className="min-h-dvh px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">แผนผังครอบครัว</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground">แผนผังครอบครัว</h1>
        </div>
        <TreePageSkeleton />
      </div>
    </div>
  );
}
