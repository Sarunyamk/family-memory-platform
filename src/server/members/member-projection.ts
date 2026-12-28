import type { Member, Media, Prisma } from "@/generated/prisma/client";
import type { MemberLifeStatus } from "@/domain/constants/members";
import type { GenerationStateResult } from "@/domain/tree/generation";
import type { DbClient } from "@/server/families/family-access";
import { generationForMember, loadActiveFamilyGraph, type ActiveFamilyGraph } from "./member-graph";

export type MemberImagePlaceholderReason = "not_ready" | "hidden" | "consent_hold";

export type MemberImageView = {
  mediaId: string | null;
  placeholder: boolean;
  reason: MemberImagePlaceholderReason | null;
};

export type MemberProfileView = {
  memberId: string;
  familyId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  birthMonth: number | null;
  birthDay: number | null;
  deathYear: number | null;
  lifeStatus: MemberLifeStatus;
  lifeBookColor: string | null;
  occupation: string | null;
  hobbies: string | null;
  catchphrase: string | null;
  likes: string | null;
  dislikes: string | null;
  bio: string | null;
  portrait: MemberImageView | null;
  cardImage: MemberImageView | null;
  displayImage: {
    source: "cardImage" | "portrait" | "placeholder";
    mediaId: string | null;
  };
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  ownerLinked: boolean;
  profileRevision: number;
  custodyRevision: number;
  createdAt: string;
  updatedAt: string;
};

type MediaStateRow = Pick<Media, "id" | "status" | "visibility" | "consentHold">;

export async function loadMediaStateMap(
  db: Pick<Prisma.TransactionClient, "media">,
  mediaIds: ReadonlyArray<string | null | undefined>,
): Promise<Map<string, MediaStateRow>> {
  const uniqueIds = [...new Set(mediaIds.filter((id): id is string => Boolean(id)))];
  if (uniqueIds.length === 0) return new Map();
  const rows = await db.media.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, status: true, visibility: true, consentHold: true },
  });
  return new Map(rows.map((row) => [row.id, row]));
}

export function projectMemberImage(
  mediaId: string | null,
  mediaMap: ReadonlyMap<string, MediaStateRow>,
): MemberImageView | null {
  if (!mediaId) return null;
  const media = mediaMap.get(mediaId);
  if (!media) {
    return { mediaId: null, placeholder: true, reason: "not_ready" };
  }
  if (media.visibility === "hidden") {
    return { mediaId: null, placeholder: true, reason: "hidden" };
  }
  if (media.consentHold) {
    return { mediaId: null, placeholder: true, reason: "consent_hold" };
  }
  if (media.status !== "ready") {
    return { mediaId: null, placeholder: true, reason: "not_ready" };
  }
  return { mediaId: media.id, placeholder: false, reason: null };
}

export function resolveMemberDisplayImage(
  portrait: MemberImageView | null,
  cardImage: MemberImageView | null,
): MemberProfileView["displayImage"] {
  if (cardImage && cardImage.mediaId) {
    return { source: "cardImage", mediaId: cardImage.mediaId };
  }
  if (portrait && portrait.mediaId) {
    return { source: "portrait", mediaId: portrait.mediaId };
  }
  return { source: "placeholder", mediaId: null };
}

export function projectMemberProfile(params: {
  member: Member;
  generation: GenerationStateResult;
  mediaMap: ReadonlyMap<string, MediaStateRow>;
}): MemberProfileView {
  const { member, generation, mediaMap } = params;
  const portrait = projectMemberImage(member.portraitMediaId, mediaMap);
  const cardImage = projectMemberImage(member.cardImageMediaId, mediaMap);
  const displayImage = resolveMemberDisplayImage(portrait, cardImage);
  return {
    memberId: member.id,
    familyId: member.familyId,
    nickname: member.nickname,
    alias: member.alias,
    birthYear: member.birthYear,
    birthYearUnknown: member.birthYearUnknown,
    birthMonth: member.birthMonth,
    birthDay: member.birthDay,
    deathYear: member.deathYear,
    lifeStatus: member.lifeStatus as MemberLifeStatus,
    lifeBookColor: member.lifeBookColor,
    occupation: member.occupation,
    hobbies: member.hobbies,
    catchphrase: member.catchphrase,
    likes: member.likes,
    dislikes: member.dislikes,
    bio: member.bio,
    portrait,
    cardImage,
    displayImage,
    effectiveGeneration: generation.effectiveGeneration,
    computedGeneration: generation.computedGeneration,
    hasOverride: generation.hasOverride,
    generationConflict: generation.conflict,
    ownerLinked: member.ownerUserId !== null,
    profileRevision: member.profileRevision,
    custodyRevision: member.custodyRevision,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  };
}

export async function loadMemberProfileView(params: {
  db: DbClient;
  familyId: string;
  member: Member;
  graph?: ActiveFamilyGraph;
}): Promise<MemberProfileView> {
  const { db, familyId, member } = params;
  const graph = params.graph ?? (await loadActiveFamilyGraph(db, familyId));
  const mediaMap = await loadMediaStateMap(db, [member.portraitMediaId, member.cardImageMediaId]);
  return projectMemberProfile({
    member,
    generation: generationForMember(graph, member.id),
    mediaMap,
  });
}
