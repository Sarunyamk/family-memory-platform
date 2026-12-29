import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/ui/filter-chip";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeFilterOption, TreeViewMode } from "../types";
import { TreeViewSwitch } from "./tree-view-switch";

export type TreeToolbarProps = {
  viewMode: TreeViewMode;
  onViewModeChange: (value: TreeViewMode) => void;
  onReplayGrowth: () => void;
  query: string;
  onQueryChange: (value: string) => void;
  showFilters: boolean;
  generationOptions: readonly TreeFilterOption[];
  generation: string;
  onGenerationChange: (value: string) => void;
  lifeStatusOptions: readonly TreeFilterOption[];
  lifeStatus: string;
  onLifeStatusChange: (value: string) => void;
  statusText: string;
};

export function TreeToolbar({
  viewMode,
  onViewModeChange,
  onReplayGrowth,
  query,
  onQueryChange,
  showFilters,
  generationOptions,
  generation,
  onGenerationChange,
  lifeStatusOptions,
  lifeStatus,
  onLifeStatusChange,
  statusText,
}: TreeToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-3 shadow-soft backdrop-blur sm:gap-3 sm:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="tree-search" className="sr-only">
            {TREE_CONTENT.searchLabel}
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted"
          >
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path
              d="m16 16 4.5 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <input
            id="tree-search"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={TREE_CONTENT.searchPlaceholder}
            autoComplete="off"
            enterKeyHint="search"
            className={joinClassNames(
              TEXT_FIELD_INPUT_CLASSES,
              "border-input-border pl-11 pr-14 [&::-webkit-search-cancel-button]:hidden",
            )}
          />
          {query.length > 0 ? (
            <button
              type="button"
              aria-label={TREE_CONTENT.searchClearLabel}
              title={TREE_CONTENT.searchClearLabel}
              onClick={() => onQueryChange("")}
              className="absolute right-1 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full text-ink-2 transition-colors hover:bg-gold-pale/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
                <path
                  d="m7 7 10 10M17 7 7 17"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TreeViewSwitch value={viewMode} onChange={onViewModeChange} />
          <Button
            type="button"
            variant="primary"
            onClick={onReplayGrowth}
            title={TREE_CONTENT.growthReplayLabel}
            className="our-tree-replay-button"
          >
            <span aria-hidden="true">↻</span>
            {TREE_CONTENT.replayGrowthLabel}
          </Button>
        </div>
      </div>
      {showFilters ? (
        <div className="grid gap-4 border-t border-gold-soft/50 pt-3 lg:grid-cols-2">
          <div
            role="group"
            aria-label={TREE_CONTENT.generationFilterLabel}
            className="flex flex-col gap-2"
          >
            <p className="text-meta font-medium text-muted">{TREE_CONTENT.generationFilterLabel}</p>
            <div className="flex flex-wrap gap-2">
              {generationOptions.map((option) => (
                <FilterChip
                  key={option.value}
                  pressed={option.value === generation}
                  onClick={() => onGenerationChange(option.value)}
                >
                  {option.label}
                </FilterChip>
              ))}
            </div>
          </div>
          <div
            role="group"
            aria-label={TREE_CONTENT.lifeStatusFilterLabel}
            className="flex flex-col gap-2"
          >
            <p className="text-meta font-medium text-muted">{TREE_CONTENT.lifeStatusFilterLabel}</p>
            <div className="flex flex-wrap gap-2">
              {lifeStatusOptions.map((option) => (
                <FilterChip
                  key={option.value}
                  pressed={option.value === lifeStatus}
                  onClick={() => onLifeStatusChange(option.value)}
                >
                  {option.label}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      <p role="status" aria-live="polite" className="text-meta text-muted">
        {statusText}
      </p>
    </div>
  );
}
