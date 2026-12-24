import { FilterChip } from "@/components/ui/filter-chip";
import type { MemberFilterOption } from "../types";

export type MemberFilterGroupProps = {
  label: string;
  options: readonly MemberFilterOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
};

export function MemberFilterGroup({
  label,
  options,
  selectedValue,
  onSelect,
}: MemberFilterGroupProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <p className="text-meta font-medium text-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <FilterChip
            key={option.value}
            pressed={option.value === selectedValue}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </FilterChip>
        ))}
      </div>
    </div>
  );
}
