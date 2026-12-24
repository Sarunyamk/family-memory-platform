import type { TreeMemberCardDisplay, TreeMemberDisplaySource } from "../types";
import { TREE_CONTENT } from "../constants/tree-content";
import { formatThaiDigits } from "./format-thai-digits";
import { formatTreeLifeYears } from "./format-tree-life-years";
import { MEMBER_LIFE_STATUS_PRESENTATION } from "@/features/members/constants/member-display";
import type { BadgeTone } from "@/lib/constants/ui/badge";
import { resolveTreePortraitVariant } from "./resolve-tree-portrait-variant";

function resolveInitial(nickname: string): string {
  const first = Array.from(nickname.trim())[0];
  return first ? first.toUpperCase() : "?";
}

function resolveBirthYearLabel(member: TreeMemberDisplaySource): string {
  if (member.birthYearUnknown || member.birthYear === null) {
    return TREE_CONTENT.factsUnknownBirthLabel;
  }
  return `พ.ศ. ${member.birthYear}`;
}

function resolveGenerationTone(member: TreeMemberDisplaySource): BadgeTone {
  if (member.generationConflict) return "warning";
  if (member.hasOverride) return "accent";
  return "primary";
}

/** Builds display-ready labels and prompt states for one tree member card. */
export function buildTreeMemberCardDisplay(
  member: TreeMemberDisplaySource,
  options: { rootMemberIds: readonly string[]; selectedMemberId: string | null },
): TreeMemberCardDisplay {
  const lifeStatus = MEMBER_LIFE_STATUS_PRESENTATION[member.lifeStatus];
  const lifeYears = formatTreeLifeYears(member);
  return {
    memberId: member.memberId,
    nickname: member.nickname,
    initial: resolveInitial(member.nickname),
    alias: member.alias,
    birthYearLabel: resolveBirthYearLabel(member),
    lifeYearsLabel: lifeYears.yearsLabel,
    isDeceased: lifeYears.isDeceased,
    generationNumeral: formatThaiDigits(member.effectiveGeneration),
    portraitVariant: resolveTreePortraitVariant(member.memberId),
    imageMediaId: member.displayImage?.mediaId ?? null,
    lifeStatusLabel: lifeStatus.label,
    lifeStatusTone: lifeStatus.tone,
    generationLabel: `รุ่นที่ ${member.effectiveGeneration}`,
    generationTone: resolveGenerationTone(member),
    generationConflict: member.generationConflict,
    isRoot: options.rootMemberIds.includes(member.memberId),
    isSelected: options.selectedMemberId === member.memberId,
  };
}
