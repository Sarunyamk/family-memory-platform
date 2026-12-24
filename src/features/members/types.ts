import type { MemberLifeStatus, MemberRelativeKind } from "@/domain/constants/members";
import type { LifeBookEventDate, LifeBookLikeInfo } from "@/domain/life-book/life-book-order";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export type MemberCardSource = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  deathYear: number | null;
  lifeStatus: MemberLifeStatus;
  occupation: string | null;
  hobbies: string | null;
  catchphrase: string | null;
  bio: string | null;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  ownerLinked: boolean;
};

export type MemberProfileSource = MemberCardSource & {
  likes: string | null;
  dislikes: string | null;
};

export type MemberProfileApiView = MemberProfileSource & {
  familyId: string;
  profileRevision: number;
  custodyRevision: number;
  createdAt: string;
  updatedAt: string;
};

export type MemberListPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type MemberListResponseData = {
  members: MemberProfileApiView[];
  pageInfo: MemberListPageInfo;
};

export type MemberCardDetail = {
  label: string;
  value: string;
};

export type MemberCardView = {
  memberId: string;
  nickname: string;
  initial: string;
  alias: string | null;
  lifeStatus: MemberLifeStatus;
  effectiveGeneration: number;
  lifeStatusLabel: string;
  lifeStatusTone: BadgeTone;
  generationLabel: string;
  generationTone: BadgeTone;
  details: readonly MemberCardDetail[];
  bio: string | null;
  ownerLabel: string;
};

export type MemberProfileDetailView = {
  memberId: string;
  nickname: string;
  initial: string;
  alias: string | null;
  lifeStatus: MemberLifeStatus;
  effectiveGeneration: number;
  lifeStatusLabel: string;
  lifeStatusTone: BadgeTone;
  generationLabel: string;
  generationTone: BadgeTone;
  facts: readonly MemberCardDetail[];
  bio: string | null;
  ownerLabel: string;
};

export type MemberRelativeEntryView = {
  memberId: string;
  nickname: string;
};

export type MemberRelativeGroupView = {
  label: string;
  members: readonly MemberRelativeEntryView[];
};

export type MemberRelativeApiGroup = {
  kind: MemberRelativeKind;
  members: MemberRelativeEntryView[];
};

export type LifeBookMemoryApiCard = {
  memoryId: string;
  title: string;
  eventDate: LifeBookEventDate;
  coverMedia: {
    mediaId: string | null;
    placeholder: boolean;
    reason: string | null;
  } | null;
  archived: boolean;
  likeInfo: LifeBookLikeInfo | null;
};

export type LifeBookMemoryView = {
  memoryId: string;
  title: string;
  eventDateLabel: string;
  archived: boolean;
  likeSummary: string | null;
};

export type MemberFilterOption = {
  value: string;
  label: string;
};
