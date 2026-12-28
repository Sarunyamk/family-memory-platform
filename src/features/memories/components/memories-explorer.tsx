"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { useMemoriesExplorer } from "../hooks/use-memories-explorer";
import type { MemoryListItemView, MemoryListPageInfo, MemoryListStatusFilter } from "../types";
import { MemoriesToolbar } from "./memories-toolbar";
import { MemoryCard } from "./memory-card";
import { MemoryMascotPeek } from "./memory-mascot-peek";

export type MemoriesExplorerProps = {
  familyId: string;
  initialItems: readonly MemoryListItemView[];
  initialPageInfo: MemoryListPageInfo;
};

function MemoriesSkeleton() {
  return (
    <ul aria-hidden="true" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <li
          key={index}
          className="h-80 animate-pulse rounded-[20px] border border-border bg-surface/80"
        />
      ))}
    </ul>
  );
}

/** Client Memories surface: status filter, cursor pages, and like toggles. */
export function MemoriesExplorer({
  familyId,
  initialItems,
  initialPageInfo,
}: MemoriesExplorerProps) {
  const explorer = useMemoriesExplorer({ familyId, initialItems, initialPageInfo });
  const showLoading = explorer.phase === "loading";
  const showError = explorer.phase === "error";
  const showEmpty = explorer.phase === "idle" && explorer.items.length === 0;
  const showGrid = explorer.phase === "idle" && explorer.items.length > 0;
  const emptyTitle =
    explorer.statusFilter === "archived"
      ? MEMORIES_CONTENT.emptyArchivedTitle
      : explorer.statusFilter === "published"
        ? MEMORIES_CONTENT.emptyPublishedTitle
        : MEMORIES_CONTENT.emptyAllTitle;
  const emptyDescription =
    explorer.statusFilter === "archived"
      ? MEMORIES_CONTENT.emptyArchivedDescription
      : explorer.statusFilter === "published"
        ? MEMORIES_CONTENT.emptyPublishedDescription
        : MEMORIES_CONTENT.emptyAllDescription;
  const handleStatusChange = (status: MemoryListStatusFilter) => {
    explorer.setStatusFilter(status);
  };
  const handleToggleLike = (memoryId: string) => {
    void explorer.toggleLike(memoryId);
  };

  return (
    <div className="flex flex-col gap-5">
      <MemoriesToolbar
        statusFilter={explorer.statusFilter}
        onStatusChange={handleStatusChange}
        resultCount={explorer.items.length}
      />
      {explorer.likeError ? (
        <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
          {`${MEMORIES_CONTENT.likeErrorPrefix}${explorer.likeError}`}
        </p>
      ) : null}
      {showLoading ? (
        <>
          <p role="status" className="text-meta text-muted">
            {MEMORIES_CONTENT.loading}
          </p>
          <MemoriesSkeleton />
        </>
      ) : null}
      {showError ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col items-center gap-3 rounded-2xl border border-danger/40 bg-danger-soft/40 p-5 text-center"
        >
          <AtteeMascot size="md" state="error" className="mx-auto" />
          <p className="font-serif text-h3 font-semibold text-foreground">
            {MEMORIES_CONTENT.errorTitle}
          </p>
          <p className="text-meta font-medium text-danger">{explorer.errorMessage}</p>
          <Button type="button" variant="secondary" onClick={explorer.retry}>
            {MEMORIES_CONTENT.retry}
          </Button>
        </div>
      ) : null}
      {showEmpty ? (
        <EmptyState
          illustration={<MemoryMascotPeek />}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : null}
      {showGrid ? (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {explorer.items.map((item, index) => (
              <li key={item.memoryId}>
                <MemoryCard
                  familyId={familyId}
                  item={item}
                  likePending={explorer.likePendingId === item.memoryId}
                  likeDisabled={explorer.likePendingId !== null}
                  likeBloom={explorer.likeBloomByMemoryId[item.memoryId] ?? null}
                  onToggleLike={handleToggleLike}
                  itemIndex={index}
                />
              </li>
            ))}
          </ul>
          {explorer.loadMoreError ? (
            <p
              role="alert"
              className="our-notice-reveal text-center text-meta font-medium text-danger"
            >
              {`${MEMORIES_CONTENT.loadMoreErrorPrefix}${explorer.loadMoreError}`}
            </p>
          ) : null}
          {explorer.pageInfo.hasMore ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                disabled={explorer.loadingMore}
                onClick={() => {
                  void explorer.loadMore();
                }}
              >
                {explorer.loadingMore ? MEMORIES_CONTENT.loadingMore : MEMORIES_CONTENT.loadMore}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
