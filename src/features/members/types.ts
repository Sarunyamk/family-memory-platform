import type { MemberLifeStatus } from "@/domain/constants/members";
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

export type MemberProfileSource = MemberCardSource & {
  likes: string | null;
  dislikes: string | null;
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

export type MemberRelativeGroup = {
  label: string;
  names: readonly string[];
};

export type LifeBookMemoryPreview = {
  memoryId: string;
  title: string;
  eventDateLabel: string;
  excerpt: string;
};

export type MemberFilterOption = {
  value: string;
  label: string;
};

export type MemberListFilters = {
  query: string;
  generation: string;
  lifeStatus: string;
};
