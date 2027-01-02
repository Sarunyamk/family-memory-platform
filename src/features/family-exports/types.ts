import type { ExportFormat, ExportKind, ExportStatus } from "@/domain/constants/exports";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";

/** Requester-safe projection returned by `/api/families/[familyId]/exports`. */
export type FamilyExportView = {
  exportId: string;
  kind: ExportKind;
  format: ExportFormat;
  status: ExportStatus;
  familyId: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  fileSize: number | null;
  invalidatedAt: string | null;
  invalidationReason: string | null;
  errorCode: string | null;
};

export type FamilyExportPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type FamilyExportListData = {
  exports: FamilyExportView[];
  pageInfo: FamilyExportPageInfo;
};

export type DownloadFamilyExportResult = { ok: true } | { ok: false; error: ApiErrorPayload };
