"use client";

import { Button } from "@/components/ui/button";
import type { MemberFilterOption, MemberListPageInfo, MemberProfileApiView } from "../types";
import { useMemberListExplorer } from "../hooks/use-member-list-explorer";
import { MemberListEmpty } from "./member-list-empty";
import { MemberListError } from "./member-list-error";
import { MemberListGrid } from "./member-list-grid";
import { MemberListNoResults } from "./member-list-no-results";
import { MemberListSkeleton } from "./member-list-skeleton";
import { MemberListToolbar } from "./member-list-toolbar";

export type MemberListExplorerProps = {
  familyId: string;
  initialMembers: readonly MemberProfileApiView[];
  initialPageInfo: MemberListPageInfo;
  generationOptions: readonly MemberFilterOption[];
  lifeStatusOptions: readonly MemberFilterOption[];
};

export function MemberListExplorer({
  familyId,
  initialMembers,
  initialPageInfo,
  generationOptions,
  lifeStatusOptions,
}: MemberListExplorerProps) {
  const {
    query,
    setQuery,
    generation,
    setGeneration,
    lifeStatus,
    setLifeStatus,
    cards,
    pageInfo,
    status,
    errorMessage,
    loadingMore,
    loadMoreError,
    hasActiveFilters,
    loadMore,
    retry,
    resetFilters,
  } = useMemberListExplorer({ familyId, initialMembers, initialPageInfo });

  const showEmpty = status === "idle" && cards.length === 0 && !hasActiveFilters;
  const showNoResults = status === "idle" && cards.length === 0 && hasActiveFilters;
  const showList = status === "idle" && cards.length > 0;

  return (
    <div className="flex flex-col gap-5">
      <MemberListToolbar
        query={query}
        onQueryChange={setQuery}
        generationOptions={generationOptions}
        generation={generation}
        onGenerationChange={setGeneration}
        lifeStatusOptions={lifeStatusOptions}
        lifeStatus={lifeStatus}
        onLifeStatusChange={setLifeStatus}
        resultCount={cards.length}
        hasMore={status === "idle" && pageInfo.hasMore}
      />
      {status === "loading" ? <MemberListSkeleton /> : null}
      {status === "error" ? <MemberListError message={errorMessage} onRetry={retry} /> : null}
      {showEmpty ? <MemberListEmpty /> : null}
      {showNoResults ? <MemberListNoResults onClear={resetFilters} /> : null}
      {showList ? (
        <>
          <MemberListGrid cards={cards} familyId={familyId} />
          {pageInfo.hasMore ? (
            <div className="flex flex-col items-center gap-2">
              {loadMoreError ? (
                <p role="alert" className="text-meta font-medium text-danger">
                  {loadMoreError}
                </p>
              ) : null}
              <Button type="button" variant="secondary" disabled={loadingMore} onClick={loadMore}>
                {loadingMore ? "กำลังโหลดเพิ่มเติม..." : "โหลดสมาชิกเพิ่มเติม"}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
