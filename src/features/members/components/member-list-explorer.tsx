"use client";

import type { MemberCardView, MemberFilterOption } from "../types";
import { useMemberListExplorer } from "../hooks/use-member-list-explorer";
import { MemberListGrid } from "./member-list-grid";
import { MemberListNoResults } from "./member-list-no-results";
import { MemberListToolbar } from "./member-list-toolbar";

export type MemberListExplorerProps = {
  cards: readonly MemberCardView[];
  generationOptions: readonly MemberFilterOption[];
  lifeStatusOptions: readonly MemberFilterOption[];
};

export function MemberListExplorer({
  cards,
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
    filteredCards,
    resetFilters,
  } = useMemberListExplorer(cards);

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
        visibleCount={filteredCards.length}
        totalCount={cards.length}
      />
      {filteredCards.length === 0 ? (
        <MemberListNoResults onClear={resetFilters} />
      ) : (
        <MemberListGrid cards={filteredCards} />
      )}
    </div>
  );
}
