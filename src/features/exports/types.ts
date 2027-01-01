import type { ExportFormat, ExportKind, ExportStatus } from "@/domain/constants/exports";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";

/** Requester-safe projection returned by `/api/me/exports`. */
export type MyExportView = {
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

export type MyExportPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type MyExportListData = {
  exports: MyExportView[];
  pageInfo: MyExportPageInfo;
};

export type DownloadMyExportResult = { ok: true } | { ok: false; error: ApiErrorPayload };
