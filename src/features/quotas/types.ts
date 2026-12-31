import type { QuotaFeature, QuotaRequestStatus } from "@/domain/constants/quotas";

export type QuotaFeatureView = {
  feature: QuotaFeature;
  used: number;
  ceiling: number;
  remaining: number;
  revision: number;
};

export type QuotaMediaCapsView = {
  maxImages: number;
  maxVideos: number;
  maxVideoDurationSeconds: number;
};

export type StoragePoolView = {
  usedBytes: number;
  reservedBytes: number;
  pendingCleanupBytes: number;
  ceilingBytes: number;
  remainingBytes: number;
  revision: number;
};

export type StorageRequestView = {
  requestId: string;
  familyId: string;
  requesterUserId: string;
  requestedBytes: number;
  reason: string | null;
  status: QuotaRequestStatus;
  grantedBytes: number | null;
  decidedByUserId: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  closedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type StorageRequestListData = {
  requests: StorageRequestView[];
  pageInfo: QuotaRequestPageInfo;
};

export type StorageRequestCreateInput = {
  requestedBytes: number;
  reason?: string;
};

export type FamilyQuotasView = {
  familyId: string;
  userId: string;
  quotas: QuotaFeatureView[];
  mediaCaps: QuotaMediaCapsView;
  storage: StoragePoolView;
};

export type QuotaRequestView = {
  requestId: string;
  familyId: string;
  userId: string;
  feature: QuotaFeature;
  requestedCeiling: number;
  reason: string | null;
  status: QuotaRequestStatus;
  grantedCeiling: number | null;
  decidedByUserId: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  closedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type QuotaRecordView = {
  familyId: string;
  userId: string;
  feature: QuotaFeature;
  ceiling: number;
  revision: number;
  updatedAt: string;
};

export type ApproveQuotaRequestResult = {
  request: QuotaRequestView;
  quota: QuotaRecordView;
};

export type DirectAdjustQuotaResult = {
  quota: QuotaRecordView;
  closedRequest: QuotaRequestView | null;
};

export type QuotaRequestPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type QuotaRequestListData = {
  requests: QuotaRequestView[];
  pageInfo: QuotaRequestPageInfo;
};

export type QuotaMemberOption = {
  userId: string;
  username: string;
  roles: string[];
};

export type QuotaRequestQueryParams = {
  userId?: string;
  cursor?: string;
  limit?: number;
};

export type QuotaRequestCreateInput = {
  feature: QuotaFeature;
  requestedCeiling: number;
  reason?: string;
};
