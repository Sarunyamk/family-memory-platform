import type { MemberLifeStatus, MemberRelativeKind } from "@/domain/constants/members";
import type {
  PartnerSubtype,
  RelationshipKind,
  RelationshipSubtype,
  RelationshipWarning,
} from "@/domain/constants/relationships";
import type { LifeBookEventDate, LifeBookLikeInfo } from "@/domain/life-book/life-book-order";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export type MemberImagePlaceholderReason = "not_ready" | "hidden" | "consent_hold";

export type MemberImageApiView = {
  mediaId: string | null;
  placeholder: boolean;
  reason: MemberImagePlaceholderReason | null;
};

export type MemberDisplayImageApiView = {
  source: "cardImage" | "portrait" | "placeholder";
  mediaId: string | null;
};

export type MemberDisplayImageView = {
  source: "cardImage" | "portrait" | "placeholder";
  mediaId: string | null;
  isPlaceholder: boolean;
  reason: MemberImagePlaceholderReason | null;
};

export type MemberImageKind = "portrait" | "cardImage";

export type MemberCardSource = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  birthMonth: number | null;
  birthDay: number | null;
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
  portrait?: MemberImageApiView | null;
  cardImage?: MemberImageApiView | null;
  displayImage?: MemberDisplayImageApiView | null;
};

export type MemberProfileSource = MemberCardSource & {
  likes: string | null;
  dislikes: string | null;
  lifeBookColor: string | null;
  profileRevision?: number;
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
  displayImage: MemberDisplayImageView;
};

export type LifeBookShelfBook = {
  memberId: string;
  nickname: string;
  alias: string | null;
  lifeStatus: MemberLifeStatus;
  lifeBookColor: string | null;
  generationLabel: string;
  displayImage: MemberDisplayImageView;
  memories: LifeBookMemoryView[];
};

export type MemberProfileDetailView = {
  memberId: string;
  nickname: string;
  initial: string;
  alias: string | null;
  lifeStatus: MemberLifeStatus;
  birthMonth: number | null;
  birthDay: number | null;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  lifeStatusLabel: string;
  lifeStatusTone: BadgeTone;
  generationLabel: string;
  generationTone: BadgeTone;
  facts: readonly MemberCardDetail[];
  bio: string | null;
  ownerLabel: string;
  displayImage: MemberDisplayImageView;
  portraitMediaId: string | null;
  cardImageMediaId: string | null;
  profileRevision: number;
};

export type MemberImageMutationResult = {
  memberId: string;
  imageKind: MemberImageKind;
  mediaId: string | null;
  profileRevision: number;
};

export type MemberDeleteData = {
  memberId: string;
  deletedAt: string;
  treeRevision: number;
};

export type MemberRestoreData = {
  resourceType: "member";
  resourceId: string;
  deletedAt: string;
  deletedByUserId: string | null;
  originalOwner: { userId: string } | null;
  refCount: number;
  restoredAt: string;
  treeRevision: number;
};

export type DeletedMemberRestoreItem = {
  memberId: string;
  deletedAtLabel: string;
};

export type MemberGenerationData = {
  memberId: string;
  mode: "computed" | "override";
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  conflict: boolean;
  treeRevision: number;
};

export type MemberCustodyUser = {
  userId: string;
  username: string | null;
  displayName: string;
};

export type MemberHelperView = MemberCustodyUser & {
  status: "active" | "suspended";
  confirmedAt: string | null;
  userStatus: "active" | "inactive";
};

export type MemberCustodyData = {
  custodyRevision: number;
  ownerLinked: boolean;
  canManageHelpers: boolean;
  canConfirmHelpers: boolean;
  canManageCustodian: boolean;
  helpers: MemberHelperView[];
  familyUsers: MemberCustodyUser[];
  custodian: MemberCustodyUser | null;
};

export type MemberHelperAddData = {
  memberId: string;
  userId: string;
  status: "active" | "suspended";
  confirmedAt: string | null;
  custodyRevision: number;
};

export type MemberHelperRemoveData = {
  memberId: string;
  userId: string;
  custodyRevision: number;
};

export type MemberHelperApiItem = {
  userId: string;
  username: string | null;
  status: "active" | "suspended";
  confirmedAt: string | null;
  userStatus: "active" | "inactive";
};

export type MemberHelpersConfirmData = {
  memberId: string;
  activeHelperUserIds: string[];
  custodyRevision: number;
  helpers: MemberHelperApiItem[];
};

export type MemberCustodianSetData = {
  memberId: string;
  custodianUserId: string;
  custodyRevision: number;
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
  coverMediaId: string | null;
};

export type MemberFilterOption = {
  value: string;
  label: string;
};

export type MemberRelationshipCandidate = {
  memberId: string;
  nickname: string;
  alias: string | null;
};

export type MemberRelationshipCouple = {
  coupleId: string;
  subtype: PartnerSubtype;
  members: readonly [MemberRelationshipCandidate, MemberRelationshipCandidate];
};

export type RelationshipApiView = {
  relationshipId: string;
  familyId: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
  createdAt: string;
  updatedAt: string;
};

export type RelationshipMutationData = {
  relationship: RelationshipApiView;
  warnings: RelationshipWarning[];
  treeRevision: number;
};

export type RelationshipDeleteData = {
  relationshipId: string;
  deletedAt: string;
  treeRevision: number;
};

export type RelationshipRestoreData = {
  resourceType: "relationship";
  resourceId: string;
  deletedAt: string;
  deletedByUserId: string | null;
  originalOwner: null;
  refCount: number;
  restoredAt: string;
  treeRevision: number;
};

export type MemberRelationshipRowView = {
  relationshipId: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  fromNickname: string;
  toNickname: string;
  subtype: RelationshipSubtype;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
  deletedAt: string | null;
};

export type MemberCreatePageData = {
  relationshipCandidates: MemberRelationshipCandidate[];
  couples: MemberRelationshipCouple[];
  canUploadProfileImages: boolean;
};

export type MemberSiblingOrderMember = {
  memberId: string;
  nickname: string;
  alias: string | null;
};

export type MemberSiblingOrderGroupView = {
  parentSetKey: string;
  parentMembers: MemberSiblingOrderMember[];
  childMembers: MemberSiblingOrderMember[];
  storedRevision: number | null;
  memberIsChild: boolean;
  memberIsParent: boolean;
};

export type MemberSiblingOrderSaveData = {
  familyId: string;
  parentSetKey: string;
  orderedChildMemberIds: string[];
  revision: number;
  treeRevision: number;
};

export type MemberRelationshipsPageData = {
  member: { memberId: string; nickname: string };
  treeRevision: number;
  candidates: MemberRelationshipCandidate[];
  couples: MemberRelationshipCouple[];
  relationships: MemberRelationshipRowView[];
  deletedRelationships: MemberRelationshipRowView[];
  siblingGroups: MemberSiblingOrderGroupView[];
  canRestore: boolean;
};
