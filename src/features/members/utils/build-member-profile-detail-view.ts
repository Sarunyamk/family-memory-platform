import type { MemberCardDetail, MemberProfileDetailView, MemberProfileSource } from "../types";
import { buildMemberCardView } from "./build-member-card-view";

/** Converts raw Member profile data into display-ready facts for the profile detail UI. */
export function buildMemberProfileDetailView(source: MemberProfileSource): MemberProfileDetailView {
  const card = buildMemberCardView(source);
  const facts: MemberCardDetail[] = [...card.details];
  if (source.likes) facts.push({ label: "ความชอบ", value: source.likes });
  if (source.dislikes) facts.push({ label: "ไม่ชอบ", value: source.dislikes });
  return {
    memberId: card.memberId,
    nickname: card.nickname,
    initial: card.initial,
    alias: card.alias,
    lifeStatus: card.lifeStatus,
    birthMonth: source.birthMonth,
    birthDay: source.birthDay,
    effectiveGeneration: card.effectiveGeneration,
    computedGeneration: source.computedGeneration,
    hasOverride: source.hasOverride,
    generationConflict: source.generationConflict,
    lifeStatusLabel: card.lifeStatusLabel,
    lifeStatusTone: card.lifeStatusTone,
    generationLabel: card.generationLabel,
    generationTone: card.generationTone,
    facts,
    bio: card.bio,
    ownerLabel: card.ownerLabel,
    displayImage: card.displayImage,
    portraitMediaId: source.portrait?.mediaId ?? null,
    cardImageMediaId: source.cardImage?.mediaId ?? null,
    profileRevision: source.profileRevision ?? 1,
  };
}
