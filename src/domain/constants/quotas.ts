export const QUOTA_FEATURES = ["boards", "memories", "capsules"] as const;
export type QuotaFeature = (typeof QUOTA_FEATURES)[number];

export const QUOTA_REQUEST_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "received",
] as const;
export type QuotaRequestStatus = (typeof QUOTA_REQUEST_STATUSES)[number];

export const DEFAULT_QUOTA_CEILINGS = {
  boards: 5,
  memories: 5,
  capsules: 5,
} as const satisfies Record<QuotaFeature, number>;

export const MAX_QUOTA_CEILING = 2_147_483_647;

export const DEFAULT_FAMILY_STORAGE_CAP_BYTES = 500_000_000;

export const QUOTA_MEDIA_CAPS = {
  maxImages: 20,
  maxVideos: 2,
  maxVideoDurationSeconds: 600,
} as const;

export const STORAGE_RESERVATION_KINDS = ["media_upload", "export_artifact"] as const;
export type StorageReservationKind = (typeof STORAGE_RESERVATION_KINDS)[number];

export const STORAGE_RESERVATION_STATES = ["active", "pending_cleanup", "released"] as const;
export type StorageReservationState = (typeof STORAGE_RESERVATION_STATES)[number];

export const QUOTA_AUDIT_ACTIONS = {
  request: "quota_request",
  requestCancel: "quota_request_cancel",
  decision: "quota_decision",
  quotaChange: "quota_change",
  storageCapChange: "storage_cap_change",
  storageRequest: "storage_request",
  storageRequestCancel: "storage_request_cancel",
  storageDecision: "storage_decision",
} as const;
