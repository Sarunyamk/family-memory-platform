import type {
  PrivacyRequestChannel,
  PrivacyRequestRequesterKind,
  PrivacyRequestState,
  PrivacyRequestType,
} from "@/domain/constants/privacy";

export type FamilyPrivacyRequestTargetRef = {
  resourceType: string;
  resourceId: string;
};

/** Requester-safe projection returned by the family privacy request APIs. */
export type FamilyPrivacyRequestView = {
  requestId: string;
  type: PrivacyRequestType;
  requesterKind: PrivacyRequestRequesterKind;
  requesterUserId: string | null;
  subjectMemberId: string | null;
  familyId: string | null;
  submittedByUserId: string | null;
  channel: PrivacyRequestChannel;
  targetRefs: FamilyPrivacyRequestTargetRef[];
  summary: string | null;
  state: PrivacyRequestState;
  createdAt: string;
  updatedAt: string;
  slaTargetAt: string | null;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  outcomeCode: string | null;
  outcomeSummary: string | null;
  requestRevision: number;
};

export type FamilyPrivacyMemberOption = {
  memberId: string;
  nickname: string;
};

export type CreateFamilyPrivacyRequestFormInput = {
  memberId: string;
  type: PrivacyRequestType;
  summary?: string;
};
