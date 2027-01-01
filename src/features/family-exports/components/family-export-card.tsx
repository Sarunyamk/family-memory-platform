"use client";

import { useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EXPORT_FORMAT_LABELS,
  EXPORT_KIND_LABELS,
  EXPORT_STATUS_META,
} from "@/lib/constants/export-status";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import { useFamilyExportDownload } from "../hooks/use-family-export-download";
import type { DownloadFamilyExportResult, FamilyExportView } from "../types";

export function FamilyExportCard({
  exportJob,
  onDownload,
}: {
  exportJob: FamilyExportView;
  onDownload: (exportId: string) => Promise<DownloadFamilyExportResult>;
}) {
  const download = useFamilyExportDownload({ exportJob, onDownload });
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [download.successMessage]);

  const statusMeta = EXPORT_STATUS_META[exportJob.status];
  const invalidated = Boolean(exportJob.invalidatedAt || exportJob.invalidationReason);
  const canDownload = exportJob.status === "ready" && !invalidated;
  const note = invalidated
    ? FAMILY_EXPORTS_CONTENT.invalidatedNote
    : exportJob.status === "ready"
      ? FAMILY_EXPORTS_CONTENT.readyNote
      : exportJob.status === "expired"
        ? FAMILY_EXPORTS_CONTENT.expiredNote
        : exportJob.status === "failed"
          ? FAMILY_EXPORTS_CONTENT.failedNote
          : exportJob.status === "processing"
            ? FAMILY_EXPORTS_CONTENT.processingNote
            : FAMILY_EXPORTS_CONTENT.pendingNote;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-serif text-label font-semibold text-foreground">
            {`${EXPORT_KIND_LABELS[exportJob.kind]} · ${EXPORT_FORMAT_LABELS[exportJob.format]}`}
          </h3>
          <p className="break-all text-meta text-muted">{exportJob.exportId}</p>
        </div>
        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-muted">{FAMILY_EXPORTS_CONTENT.createdLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(exportJob.createdAt)}</dd>
        <dt className="font-medium text-muted">{FAMILY_EXPORTS_CONTENT.expiresLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(exportJob.expiresAt)}</dd>
        <dt className="font-medium text-muted">{FAMILY_EXPORTS_CONTENT.fileSizeLabel}</dt>
        <dd className="break-words text-ink-2">
          {exportJob.fileSize === null
            ? FAMILY_EXPORTS_CONTENT.emptyValue
            : formatStorageBytes(exportJob.fileSize)}
        </dd>
      </dl>
      <p className="text-meta text-muted">{note}</p>
      {download.successMessage ? (
        <p
          ref={successRef}
          role="status"
          tabIndex={-1}
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {download.successMessage}
        </p>
      ) : null}
      {download.stale ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {FAMILY_EXPORTS_CONTENT.staleTitle}
            </p>
            <p className="text-meta text-ink-2">{FAMILY_EXPORTS_CONTENT.staleDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={download.reloadLatest}>
              {FAMILY_EXPORTS_CONTENT.reloadLatestLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {download.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{FAMILY_EXPORTS_CONTENT.downloadErrorTitle}</p>
          <p>{download.errorMessage}</p>
        </div>
      ) : null}
      {canDownload ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={download.pending}
            onClick={() => {
              void download.download();
            }}
          >
            {download.pending
              ? FAMILY_EXPORTS_CONTENT.downloadPendingLabel
              : FAMILY_EXPORTS_CONTENT.downloadButtonLabel}
          </Button>
        </div>
      ) : null}
    </article>
  );
}
