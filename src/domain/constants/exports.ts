export const EXPORT_KINDS = ["user", "family", "tree_pdf"] as const;
export type ExportKind = (typeof EXPORT_KINDS)[number];

export const EXPORT_FORMATS = ["zip", "pdf"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_STATUSES = ["pending", "processing", "ready", "failed", "expired"] as const;
export type ExportStatus = (typeof EXPORT_STATUSES)[number];

export const EXPORT_ACTIVE_STATUSES = ["pending", "processing", "ready"] as const;
export type ExportActiveStatus = (typeof EXPORT_ACTIVE_STATUSES)[number];

/** Export artifacts and download authorization expire after 7 days (ADR-0007). */
export const EXPORT_ARTIFACT_RETENTION_DAYS = 7;
export const EXPORT_ARTIFACT_TTL_MS = EXPORT_ARTIFACT_RETENTION_DAYS * 24 * 60 * 60 * 1000;

/** Provisional free-tier guard until Ops20 capacity/limits are measured. */
export const EXPORT_MAX_ARTIFACT_BYTES = 50 * 1024 * 1024;
export const EXPORT_MAX_MEDIA_FILES = 200;

export const EXPORT_LIST_DEFAULT_LIMIT = 20;
export const EXPORT_LIST_MAX_LIMIT = 100;
export const EXPORT_CLEANUP_DEFAULT_BATCH = 50;
export const EXPORT_CLEANUP_MAX_BATCH = 200;

export const EXPORT_ZIP_MIME_TYPE = "application/zip";
export const EXPORT_PDF_MIME_TYPE = "application/pdf";

export const EXPORT_AUDIT_ACTIONS = {
  create: "export_create",
  download: "export_download",
  deny: "export_deny",
  expire: "export_expire",
  invalidate: "export_invalidate",
  failed: "export_failed",
  cleanup: "export_cleanup",
} as const;

export const EXPORT_FAILURE_CODES = {
  tooLarge: "export_too_large",
  failed: "export_failed",
} as const;
