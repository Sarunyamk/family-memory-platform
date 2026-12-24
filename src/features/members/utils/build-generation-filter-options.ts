import { MEMBER_FILTER_ALL_VALUE } from "../constants/member-display";
import type { MemberFilterOption } from "../types";

export function buildGenerationFilterOptions(
  generations: readonly number[],
): readonly MemberFilterOption[] {
  const unique = [...new Set(generations)].sort((a, b) => a - b);
  return [
    { value: MEMBER_FILTER_ALL_VALUE, label: "ทุกรุ่น" },
    ...unique.map((generation) => ({ value: String(generation), label: `รุ่น ${generation}` })),
  ];
}
