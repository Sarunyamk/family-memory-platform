import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TREE_CONTENT } from "../constants/tree-content";

export function TreePageSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">กำลังโหลดแผนผังครอบครัว</span>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-1 py-2">
          <AtteeMascot size="sm" state="loading" />
          <p className="text-meta text-muted">{TREE_CONTENT.loadingMessage}</p>
        </div>
        <Skeleton className="h-24 w-full rounded-[22px]" />
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index} className="rounded-[18px]">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-16 w-14 rounded-[24px_24px_10px_10px]" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
