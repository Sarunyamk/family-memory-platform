import type { TreeMemberView } from "../types";
import { formatThaiDigits } from "./format-thai-digits";

export type TreeGenerationGroup = {
  generation: number;
  heading: string;
  numeral: string;
  members: TreeMemberView[];
};

/** Groups visible branch members by effective generation in ascending order. */
export function groupTreeMembersByGeneration(
  members: readonly TreeMemberView[],
): TreeGenerationGroup[] {
  const byGeneration = new Map<number, TreeMemberView[]>();
  for (const member of members) {
    const list = byGeneration.get(member.effectiveGeneration) ?? [];
    list.push(member);
    byGeneration.set(member.effectiveGeneration, list);
  }
  return [...byGeneration.entries()]
    .sort(([a], [b]) => a - b)
    .map(([generation, generationMembers]) => ({
      generation,
      numeral: formatThaiDigits(generation),
      heading: `รุ่นที่ ${generation} · ${formatThaiDigits(generation)}`,
      members: generationMembers,
    }));
}
