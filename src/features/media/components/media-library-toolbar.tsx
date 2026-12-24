import { FilterChip } from "@/components/ui/filter-chip";
import { TextField } from "@/components/ui/text-field";
import { MEDIA_LIBRARY_CONTENT } from "../constants/media-library-content";
import type { MediaLibraryStatusFilter } from "../types";

export type MediaLibraryToolbarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  statusFilter: MediaLibraryStatusFilter;
  onStatusChange: (value: MediaLibraryStatusFilter) => void;
  resultCount: number;
  hasMore: boolean;
};

export function MediaLibraryToolbar({
  query,
  onQueryChange,
  statusFilter,
  onStatusChange,
  resultCount,
  hasMore,
}: MediaLibraryToolbarProps) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-soft sm:p-5">
      <TextField
        id="media-library-search"
        label={MEDIA_LIBRARY_CONTENT.searchLabel}
        placeholder={MEDIA_LIBRARY_CONTENT.searchPlaceholder}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        autoComplete="off"
      />
      <div className="flex flex-wrap items-center gap-2">
        <FilterChip pressed={statusFilter === "visible"} onClick={() => onStatusChange("visible")}>
          {MEDIA_LIBRARY_CONTENT.tabVisible}
        </FilterChip>
        <FilterChip pressed={statusFilter === "hidden"} onClick={() => onStatusChange("hidden")}>
          {MEDIA_LIBRARY_CONTENT.tabHidden}
        </FilterChip>
        <p role="status" aria-live="polite" className="ml-auto text-meta text-muted">
          {`${MEDIA_LIBRARY_CONTENT.resultCountPrefix} ${resultCount} ${MEDIA_LIBRARY_CONTENT.resultCountSuffix}${hasMore ? " ·" : ""}`}
        </p>
      </div>
      {statusFilter === "hidden" ? (
        <p className="text-meta text-muted">{MEDIA_LIBRARY_CONTENT.hiddenTabHint}</p>
      ) : null}
    </div>
  );
}
