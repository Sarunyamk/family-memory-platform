import type {
  PrivacyRequestChannel,
  PrivacyRequestRequesterKind,
  PrivacyRequestState,
  PrivacyRequestType,
} from "@/domain/constants/privacy";
import type { QuotaRequestStatus } from "@/domain/constants/quotas";
import type { InvitationDisplayStatus } from "@/lib/constants/invitations";

export type { IssuedInvitationData } from "@/lib/invitations/issued-invitation-data";

export type AdminMembershipSummary = {
  familyId: string;
  familyName: string;
  roles: string[];
};

export type AdminUserView = {
  userId: string;
  username: string;
  status: "active" | "inactive";
  platformRole: "platform_super_admin" | null;
  accountRevision: number;
  hasCredential: boolean;
  memberships: AdminMembershipSummary[];
};

export type AdminInvitationStatus = InvitationDisplayStatus;

export type AdminRecoveryStatus = "pending" | "expired" | "used" | "revoked";

export type AdminRecoveryView = {
  recoveryId: string;
  userId: string;
  username: string;
  status: AdminRecoveryStatus;
  expiresAt: string;
  createdAt: string;
};

export type IssuedRecoveryData = {
  recoveryId: string;
  userId: string;
  username: string;
  linkToken: string;
  activationCode: string;
  expiresAt: string;
};

export type AdminInvitationView = {
  invitationId: string;
  familyId: string;
  familyName: string;
  targetUserId: string;
  targetUsername: string;
  memberId: string | null;
  memberNickname: string | null;
  roles: string[];
  status: AdminInvitationStatus;
  expiresAt: string;
  createdAt: string;
};

export type AdminFamilyMemberOption = {
  memberId: string;
  nickname: string;
  ownerUserId: string | null;
};

export type AdminFamilyOption = {
  familyId: string;
  name: string;
  members: AdminFamilyMemberOption[];
};

export type CreatePendingUserResult = {
  userId: string;
  username: string;
  status: "active";
  accountRevision: number;
};

export type UpdateUserStatusResult = {
  userId: string;
  status: "active" | "inactive";
  accountRevision: number;
};

export type UpdatePlatformRoleResult = {
  userId: string;
  platformRole: "platform_super_admin" | null;
  accountRevision: number;
};

export type AdminStoragePoolView = {
  familyId: string;
  familyName: string;
  usedBytes: number;
  reservedBytes: number;
  pendingCleanupBytes: number;
  ceilingBytes: number;
  remainingBytes: number;
  revision: number;
};

export type AdminStorageRequestStatus = QuotaRequestStatus;

export type AdminStorageRequestView = {
  requestId: string;
  familyId: string;
  familyName: string;
  requesterUserId: string;
  requesterUsername: string;
  requestedBytes: number;
  reason: string | null;
  status: AdminStorageRequestStatus;
  grantedBytes: number | null;
  decidedByUserId: string | null;
  decidedByUsername: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  closedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminStorageSystemView = {
  usedBytes: number;
  reservedBytes: number;
  pendingCleanupBytes: number;
  totalTrackedBytes: number;
  capBytes: number | null;
  remainingBytes: number | null;
};

export type AdminStorageOverview = {
  system: AdminStorageSystemView;
  families: AdminStoragePoolView[];
  storageRequests: AdminStorageRequestView[];
};

export type AdminStorageRequestRecord = {
  requestId: string;
  familyId: string;
  requesterUserId: string;
  requestedBytes: number;
  reason: string | null;
  status: AdminStorageRequestStatus;
  grantedBytes: number | null;
  decidedByUserId: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  closedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminStoragePoolRecord = {
  usedBytes: number;
  reservedBytes: number;
  pendingCleanupBytes: number;
  ceilingBytes: number;
  remainingBytes: number;
  revision: number;
};

export type UpdateStorageCapResult = {
  familyId: string;
  storageCapBytes: number;
  revision: number;
  systemCapBytes: number | null;
};

export type ApproveStorageRequestResult = {
  request: AdminStorageRequestRecord;
  storage: AdminStoragePoolRecord;
};

export type AdminPrivacyRequestTargetRef = {
  resourceType: string;
  resourceId: string;
};

export type AdminPrivacyRequestView = {
  requestId: string;
  type: PrivacyRequestType;
  requesterKind: PrivacyRequestRequesterKind;
  requesterUserId: string | null;
  subjectMemberId: string | null;
  familyId: string | null;
  submittedByUserId: string | null;
  channel: PrivacyRequestChannel;
  targetRefs: AdminPrivacyRequestTargetRef[];
  summary: string | null;
  state: PrivacyRequestState;
  assignedRole: string | null;
  createdAt: string;
  updatedAt: string;
  slaTargetAt: string | null;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  outcomeCode: string | null;
  outcomeSummary: string | null;
  requestRevision: number;
};

export type AdminPrivacyRequestPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type AdminPrivacyRequestListData = {
  requests: AdminPrivacyRequestView[];
  pageInfo: AdminPrivacyRequestPageInfo;
};

export type AdminPrivacyRequestFilters = {
  state?: PrivacyRequestState;
  type?: PrivacyRequestType;
  requesterKind?: PrivacyRequestRequesterKind;
};
