import { FilterChip } from "@/components/ui/filter-chip";
import { MEMORIES_CONTENT, MEMORY_STATUS_FILTER_OPTIONS } from "../constants/memories-content";
import type { MemoryListStatusFilter } from "../types";

export type MemoriesToolbarProps = {
  statusFilter: MemoryListStatusFilter;
  onStatusChange: (status: MemoryListStatusFilter) => void;
  resultCount: number;
};

export function MemoriesToolbar({
  statusFilter,
  onStatusChange,
  resultCount,
}: MemoriesToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="กรองสถานะความทรงจำ" className="flex flex-wrap gap-2">
        {MEMORY_STATUS_FILTER_OPTIONS.map((option) => (
          <FilterChip
            key={option.value}
            pressed={statusFilter === option.value}
            onClick={() => onStatusChange(option.value)}
          >
            {option.label}
          </FilterChip>
        ))}
      </div>
      <p className="text-meta text-muted">
        {`${MEMORIES_CONTENT.resultCountPrefix} ${resultCount} ${MEMORIES_CONTENT.resultCountSuffix}`}
      </p>
    </div>
  );
}
