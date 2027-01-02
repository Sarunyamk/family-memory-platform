"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import { useFamilyExports } from "../hooks/use-family-exports";
import type { DownloadFamilyExportResult, FamilyExportPageInfo, FamilyExportView } from "../types";
import { requestDownloadFamilyExport } from "../utils/request-download-family-export";
import { FamilyExportCard } from "./family-export-card";
import { FamilyExportCreateCard } from "./family-export-create-card";

export function FamilyExportsExplorer({
  familyId,
  initialExports,
  initialPageInfo,
}: {
  familyId: string;
  initialExports: readonly FamilyExportView[];
  initialPageInfo: FamilyExportPageInfo;
}) {
  const exportsState = useFamilyExports({ familyId, initialExports, initialPageInfo });

  async function downloadExport(exportId: string): Promise<DownloadFamilyExportResult> {
    return requestDownloadFamilyExport({ familyId, exportId });
  }

  return (
    <div className="flex flex-col gap-5">
      <FamilyExportCreateCard
        hasActiveExport={exportsState.hasActiveExport}
        onCreate={exportsState.createExport}
      />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_EXPORTS_CONTENT.listTitle}</CardTitle>
          <CardDescription>{FAMILY_EXPORTS_CONTENT.listDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {exportsState.exports.length === 0 ? (
            <EmptyState
              title={FAMILY_EXPORTS_CONTENT.listEmptyTitle}
              description={FAMILY_EXPORTS_CONTENT.listEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {exportsState.exports.map((exportJob) => (
                <li key={exportJob.exportId}>
                  <FamilyExportCard exportJob={exportJob} onDownload={downloadExport} />
                </li>
              ))}
            </ul>
          )}
          {exportsState.loadMoreError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2 text-meta font-medium text-danger"
            >
              <span>{`${FAMILY_EXPORTS_CONTENT.loadMoreErrorPrefix}${exportsState.loadMoreError}`}</span>
              <Button
                type="button"
                variant="secondary"
                disabled={exportsState.loadingMore}
                onClick={() => {
                  void exportsState.loadMore();
                }}
              >
                {FAMILY_EXPORTS_CONTENT.retryLabel}
              </Button>
            </div>
          ) : null}
          {exportsState.pageInfo.hasMore ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                disabled={exportsState.loadingMore}
                onClick={() => {
                  void exportsState.loadMore();
                }}
              >
                {exportsState.loadingMore
                  ? FAMILY_EXPORTS_CONTENT.loadMorePendingLabel
                  : FAMILY_EXPORTS_CONTENT.loadMoreLabel}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
