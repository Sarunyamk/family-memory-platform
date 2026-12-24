import { TextField } from "@/components/ui/text-field";
import type { MemberFilterOption } from "../types";
import { MemberFilterGroup } from "./member-filter-group";

export type MemberListToolbarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  generationOptions: readonly MemberFilterOption[];
  generation: string;
  onGenerationChange: (value: string) => void;
  lifeStatusOptions: readonly MemberFilterOption[];
  lifeStatus: string;
  onLifeStatusChange: (value: string) => void;
  resultCount: number;
  hasMore: boolean;
};

export function MemberListToolbar({
  query,
  onQueryChange,
  generationOptions,
  generation,
  onGenerationChange,
  lifeStatusOptions,
  lifeStatus,
  onLifeStatusChange,
  resultCount,
  hasMore,
}: MemberListToolbarProps) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-soft sm:p-5">
      <TextField
        id="member-search"
        label="ค้นหาสมาชิก"
        placeholder="ค้นจากชื่อเล่นหรือฉายา"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        autoComplete="off"
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <MemberFilterGroup
          label="กรองตามรุ่น"
          options={generationOptions}
          selectedValue={generation}
          onSelect={onGenerationChange}
        />
        <MemberFilterGroup
          label="กรองตามสถานะชีวิต"
          options={lifeStatusOptions}
          selectedValue={lifeStatus}
          onSelect={onLifeStatusChange}
        />
      </div>
      <p role="status" aria-live="polite" className="text-meta text-muted">
        {hasMore ? `แสดง ${resultCount} คน (ยังมีสมาชิกเพิ่มเติม)` : `พบ ${resultCount} คน`}
      </p>
    </div>
  );
}
