import type { BadgeTone } from "@/lib/constants/ui/badge";
import { MEMBER_LIFE_STATUS_PRESENTATION } from "../constants/member-display";
import type {
  MemberCardDetail,
  MemberCardSource,
  MemberCardView,
  MemberDisplayImageApiView,
  MemberDisplayImageView,
} from "../types";

function resolveInitial(nickname: string): string {
  const first = Array.from(nickname.trim())[0];
  return first ? first.toUpperCase() : "?";
}

function resolveLifeStatusPresentation(member: MemberCardSource): {
  label: string;
  tone: BadgeTone;
} {
  return MEMBER_LIFE_STATUS_PRESENTATION[member.lifeStatus];
}

function resolveBirthYearLabel(member: MemberCardSource): string {
  if (member.birthYearUnknown || member.birthYear === null) return "ไม่ทราบปีเกิด";
  return `พ.ศ. ${member.birthYear}`;
}

function collectDetails(member: MemberCardSource): MemberCardDetail[] {
  const details: MemberCardDetail[] = [{ label: "ปีเกิด", value: resolveBirthYearLabel(member) }];
  if (typeof member.deathYear === "number") {
    details.push({ label: "ปีเสียชีวิต", value: `พ.ศ. ${member.deathYear}` });
  }
  if (member.occupation) details.push({ label: "อาชีพ", value: member.occupation });
  if (member.hobbies) details.push({ label: "งานอดิเรก", value: member.hobbies });
  if (member.catchphrase) details.push({ label: "คำพูดติดปาก", value: `“${member.catchphrase}”` });
  if (member.generationConflict) {
    details.push({
      label: "รุ่น",
      value: `ขัดกับค่าที่คำนวณจากกราฟ (รุ่นที่ ${member.computedGeneration})`,
    });
  } else if (member.hasOverride) {
    details.push({ label: "รุ่น", value: "กำหนดรุ่นเอง" });
  }
  return details;
}

function resolveGenerationTone(member: MemberCardSource): BadgeTone {
  if (member.generationConflict) return "warning";
  if (member.hasOverride) return "accent";
  return "primary";
}

function resolveDisplayImage(
  source: MemberCardSource,
  display: MemberDisplayImageApiView | null | undefined,
): MemberDisplayImageView {
  const mediaId = display?.source && display.source !== "placeholder" ? display.mediaId : null;
  if (!mediaId || !display || display.source === "placeholder") {
    const fallbackReason = source.portrait?.reason ?? source.cardImage?.reason ?? null;
    return {
      source: "placeholder",
      mediaId: null,
      isPlaceholder: true,
      reason: fallbackReason,
    };
  }
  return {
    source: display.source,
    mediaId,
    isPlaceholder: false,
    reason: null,
  };
}

/** Converts raw Member data into display-ready strings/tones for pure UI cards. */
export function buildMemberCardView(member: MemberCardSource): MemberCardView {
  const status = resolveLifeStatusPresentation(member);
  return {
    memberId: member.memberId,
    nickname: member.nickname,
    initial: resolveInitial(member.nickname),
    alias: member.alias,
    lifeStatus: member.lifeStatus,
    effectiveGeneration: member.effectiveGeneration,
    lifeStatusLabel: status.label,
    lifeStatusTone: status.tone,
    generationLabel: `รุ่นที่ ${member.effectiveGeneration}`,
    generationTone: resolveGenerationTone(member),
    details: collectDetails(member),
    bio: member.bio,
    ownerLabel: member.ownerLinked ? "ผูกบัญชีแล้ว" : "ยังไม่ผูกบัญชี",
    displayImage: resolveDisplayImage(member, member.displayImage),
  };
}
