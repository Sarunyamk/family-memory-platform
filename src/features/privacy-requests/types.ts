import type {
  PrivacyRequestChannel,
  PrivacyRequestRequesterKind,
  PrivacyRequestState,
  PrivacyRequestType,
} from "@/domain/constants/privacy";

export type PrivacyRequestTargetRef = {
  resourceType: string;
  resourceId: string;
};

/** Requester-safe projection returned by `/api/me/privacy-requests`. */
export type MyPrivacyRequestView = {
  requestId: string;
  type: PrivacyRequestType;
  requesterKind: PrivacyRequestRequesterKind;
  requesterUserId: string | null;
  subjectMemberId: string | null;
  familyId: string | null;
  submittedByUserId: string | null;
  channel: PrivacyRequestChannel;
  targetRefs: PrivacyRequestTargetRef[];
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

export type CreateMyPrivacyRequestFormInput = {
  type: PrivacyRequestType;
  summary?: string;
};
