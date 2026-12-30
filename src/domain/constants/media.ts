export const MEDIA_TYPES = ["image", "video"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export const MEDIA_PURPOSES = [
  "board_object_image",
  "memory_cover",
  "memory_scene_image",
  "memory_scene_video",
  "profile_portrait",
  "profile_card_image",
  "capsule_content",
] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

export const MEDIA_UPLOAD_CONTEXT_TYPES = ["board", "memory_draft", "member", "capsule"] as const;
export type MediaUploadContextType = (typeof MEDIA_UPLOAD_CONTEXT_TYPES)[number];

export const MEDIA_UPLOAD_STATUSES = [
  "pending",
  "uploading",
  "processing",
  "ready",
  "failed",
  "cancelled",
  "expired",
] as const;
export type MediaUploadStatus = (typeof MEDIA_UPLOAD_STATUSES)[number];

export const MEDIA_VARIANT_KINDS = ["primary", "thumbnail", "preview", "poster"] as const;
export type MediaVariantKind = (typeof MEDIA_VARIANT_KINDS)[number];

export const MEDIA_ACCESS_VARIANTS = [
  "primary",
  "thumbnail",
  "preview",
  "poster",
  "download",
] as const;
export type MediaAccessVariant = (typeof MEDIA_ACCESS_VARIANTS)[number];

export const MEDIA_PURPOSES_BY_CONTEXT = {
  board: ["board_object_image"],
  memory_draft: ["memory_cover", "memory_scene_image", "memory_scene_video"],
  member: ["profile_portrait", "profile_card_image"],
  capsule: ["capsule_content"],
} as const satisfies Record<MediaUploadContextType, readonly MediaPurpose[]>;

export const MEDIA_TYPES_BY_PURPOSE = {
  board_object_image: ["image"],
  memory_cover: ["image"],
  memory_scene_image: ["image"],
  memory_scene_video: ["video"],
  profile_portrait: ["image"],
  profile_card_image: ["image"],
  capsule_content: ["image", "video"],
} as const satisfies Record<MediaPurpose, readonly MediaType[]>;

export const MEDIA_VARIANTS_BY_TYPE = {
  image: ["primary", "thumbnail", "preview"],
  video: ["primary", "poster", "thumbnail"],
} as const satisfies Record<MediaType, readonly MediaVariantKind[]>;

/**
 * Product-confirmed ceilings and provisional resource bounds. Byte values are
 * decimal (1 MB = 1,000,000 bytes); decoded-pixel/variant bounds are safety
 * limits pending QA device/free-tier proof and are recorded as provisional in
 * docs/adr/0048-media-foundation-r2-and-processing-assumptions.md.
 */
export const MEDIA_LIMITS = {
  imageInputMaxBytes: 20_000_000,
  imagePrimaryMaxBytes: 2_000_000,
  imagePrimaryMaxDimension: 2048,
  videoInputMaxBytes: 100_000_000,
  videoMaxDurationSeconds: 600,
  maxDecodedPixels: 100_000_000,
  maxInputDimension: 16_384,
  videoMaxFramePixels: 24_000_000,
  thumbnailMaxDimension: 320,
  previewMaxDimension: 1024,
  posterMaxDimension: 1280,
  maxDerivativeBytes: 2_000_000,
  sourceMetadataNameMaxLength: 100,
  sourcePhotoDateMaxLength: 32,
  sourceTagMemberIdsMax: 50,
} as const;

export const MEDIA_UPLOAD_POLICY = {
  uploadUrlTtlSeconds: 300,
  failedCleanupRetentionSeconds: 24 * 60 * 60,
  maxPresignedUploadBytes: MEDIA_LIMITS.videoInputMaxBytes,
  // Provisional D5e upload authorization buckets (shared audit/media state).
  maxAuthorizationsPerHourPerUser: 20,
  authorizationWindowSeconds: 60 * 60,
  maxConcurrentUploadsPerUser: 3,
  concurrencyRetryAfterSeconds: 30,
} as const;

export const MEDIA_ACCESS_URL_POLICY = {
  defaultTtlSeconds: 60,
  maxTtlSeconds: 300,
  cacheControl: "private, no-store",
} as const;

export const MEDIA_LIBRARY_POLICY = {
  defaultPageSize: 12,
  maxPageSize: 50,
  /**
   * Source scopes currently safe to expose in the Family media library.
   * Member profile uploads are Family-wide by ADR-0034. Draft Memories,
   * Capsule contents, and future group-limited sources must not join this
   * list until their current audience/recipient-time checks are implemented.
   */
  familyVisibleContextTypes: ["member"] as const,
  familyVisiblePurposes: ["profile_portrait", "profile_card_image"] as const,
  familyVisibleTypes: ["image"] as const,
} as const;

export const MEDIA_AUDIT_ACTIONS = {
  uploadInitiate: "media_upload_initiate",
  uploadComplete: "media_upload_complete",
  uploadCancel: "media_upload_cancel",
  uploadRetry: "media_upload_retry",
  uploadDuplicateUseExisting: "media_upload_duplicate_use_existing",
  uploadDuplicateUploadNew: "media_upload_duplicate_upload_new",
  sourceMetadataUpdate: "media_source_metadata_update",
  sourceHide: "media_source_hide",
  sourceUnhide: "media_source_unhide",
} as const;

export const MEDIA_DUPLICATE_POLICY = {
  /** Maximum existing files offered as exact-duplicate candidates. */
  maxCandidates: 5,
} as const;

export function isPurposeAllowedForContext(
  contextType: MediaUploadContextType,
  purpose: MediaPurpose,
): boolean {
  return (MEDIA_PURPOSES_BY_CONTEXT[contextType] as readonly MediaPurpose[]).includes(purpose);
}

export function isMediaTypeAllowedForPurpose(purpose: MediaPurpose, type: MediaType): boolean {
  return (MEDIA_TYPES_BY_PURPOSE[purpose] as readonly MediaType[]).includes(type);
}

export function isVariantAllowedForMediaType(type: MediaType, kind: MediaVariantKind): boolean {
  return (MEDIA_VARIANTS_BY_TYPE[type] as readonly MediaVariantKind[]).includes(kind);
}

export function maxInputBytesForPurpose(purpose: MediaPurpose): number {
  const allowsVideo = (MEDIA_TYPES_BY_PURPOSE[purpose] as readonly MediaType[]).includes("video");
  return allowsVideo ? MEDIA_LIMITS.videoInputMaxBytes : MEDIA_LIMITS.imageInputMaxBytes;
}
