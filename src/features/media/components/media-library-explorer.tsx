"use client";

import { useState } from "react";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { MEDIA_LIBRARY_CONTENT } from "../constants/media-library-content";
import { useMediaLibraryExplorer } from "../hooks/use-media-library-explorer";
import type {
  MediaLibraryItemView,
  MediaLibraryMemberOption,
  MediaLibraryPageInfo,
} from "../types";
import { MediaLibraryDetailPanel } from "./media-library-detail-panel";
import { MediaLibraryGrid } from "./media-library-grid";
import { MediaLibraryToolbar } from "./media-library-toolbar";

export type MediaLibraryExplorerProps = {
  familyId: string;
  initialItems: readonly MediaLibraryItemView[];
  initialPageInfo: MediaLibraryPageInfo;
  members: readonly MediaLibraryMemberOption[];
};

function LibrarySkeleton() {
  return (
    <ul aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <li
          key={index}
          className="h-64 animate-pulse rounded-[20px] border border-border bg-surface/80"
        />
      ))}
    </ul>
  );
}

/** Client library surface: search/filter/pagination, detail, metadata and hide/unhide. */
export function MediaLibraryExplorer({
  familyId,
  initialItems,
  initialPageInfo,
  members,
}: MediaLibraryExplorerProps) {
  const explorer = useMediaLibraryExplorer({ familyId, initialItems, initialPageInfo });
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const showLoading = explorer.phase === "loading";
  const showError = explorer.phase === "error";
  const showEmpty = explorer.phase === "idle" && explorer.items.length === 0;
  const showGrid = explorer.phase === "idle" && explorer.items.length > 0;
  const emptyTitle = explorer.hasActiveQuery
    ? MEDIA_LIBRARY_CONTENT.noResultsTitle
    : explorer.statusFilter === "hidden"
      ? MEDIA_LIBRARY_CONTENT.emptyHiddenTitle
      : MEDIA_LIBRARY_CONTENT.emptyVisibleTitle;
  const emptyDescription = explorer.hasActiveQuery
    ? MEDIA_LIBRARY_CONTENT.noResultsDescription
    : explorer.statusFilter === "hidden"
      ? MEDIA_LIBRARY_CONTENT.emptyHiddenDescription
      : MEDIA_LIBRARY_CONTENT.emptyVisibleDescription;

  return (
    <div className="flex flex-col gap-5">
      <MediaLibraryToolbar
        query={explorer.query}
        onQueryChange={explorer.setQuery}
        statusFilter={explorer.statusFilter}
        onStatusChange={explorer.setStatusFilter}
        resultCount={explorer.items.length}
        hasMore={explorer.phase === "idle" && explorer.pageInfo.hasMore}
      />
      <div
        className={
          selectedMediaId
            ? "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]"
            : "flex flex-col gap-5"
        }
      >
        <div className="flex min-w-0 flex-col gap-5">
          {showLoading ? (
            <>
              <p role="status" className="text-meta text-muted">
                {MEDIA_LIBRARY_CONTENT.loading}
              </p>
              <LibrarySkeleton />
            </>
          ) : null}
          {showError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col items-center gap-3 rounded-2xl border border-danger/40 bg-danger-soft/40 p-5 text-center"
            >
              <AtteeMascot size="md" state="error" className="mx-auto" />
              <p className="font-serif text-h3 font-semibold text-foreground">
                {MEDIA_LIBRARY_CONTENT.errorTitle}
              </p>
              <p className="text-meta font-medium text-danger">{explorer.errorMessage}</p>
              <Button type="button" variant="secondary" onClick={explorer.retry}>
                {MEDIA_LIBRARY_CONTENT.retry}
              </Button>
            </div>
          ) : null}
          {showEmpty ? (
            <EmptyState
              illustration={
                <AtteeMascot
                  size="md"
                  state={explorer.hasActiveQuery ? "searching" : "empty"}
                  className="mx-auto"
                />
              }
              title={emptyTitle}
              description={emptyDescription}
              action={
                explorer.hasActiveQuery ? (
                  <Button type="button" variant="secondary" onClick={explorer.resetQuery}>
                    {MEDIA_LIBRARY_CONTENT.clearSearch}
                  </Button>
                ) : undefined
              }
            />
          ) : null}
          {showGrid ? (
            <>
              <MediaLibraryGrid
                familyId={familyId}
                items={explorer.items}
                onOpen={setSelectedMediaId}
              />
              {explorer.loadMoreError ? (
                <p
                  role="alert"
                  className="our-notice-reveal text-center text-meta font-medium text-danger"
                >
                  {`${MEDIA_LIBRARY_CONTENT.loadMoreErrorPrefix}${explorer.loadMoreError}`}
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
                    {explorer.loadingMore
                      ? MEDIA_LIBRARY_CONTENT.loadingMore
                      : MEDIA_LIBRARY_CONTENT.loadMore}
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
        {selectedMediaId ? (
          <div className="min-w-0 lg:sticky lg:top-4">
            <MediaLibraryDetailPanel
              familyId={familyId}
              mediaId={selectedMediaId}
              members={members}
              onClose={() => setSelectedMediaId(null)}
              onMutated={explorer.refreshList}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
