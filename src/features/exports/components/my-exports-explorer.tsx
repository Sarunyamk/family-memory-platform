"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { EXPORTS_CONTENT } from "../constants/exports-content";
import { useMyExports } from "../hooks/use-my-exports";
import type { DownloadMyExportResult, MyExportPageInfo, MyExportView } from "../types";
import { requestDownloadMyExport } from "../utils/request-download-my-export";
import { ExportCard } from "./export-card";
import { ExportCreateCard } from "./export-create-card";

export function MyExportsExplorer({
  initialExports,
  initialPageInfo,
}: {
  initialExports: readonly MyExportView[];
  initialPageInfo: MyExportPageInfo;
}) {
  const exportsState = useMyExports({ initialExports, initialPageInfo });

  async function downloadExport(exportId: string): Promise<DownloadMyExportResult> {
    return requestDownloadMyExport(exportId);
  }

  return (
    <div className="flex flex-col gap-5">
      <ExportCreateCard
        hasActiveExport={exportsState.hasActiveExport}
        onCreate={exportsState.createExport}
      />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{EXPORTS_CONTENT.listTitle}</CardTitle>
          <CardDescription>{EXPORTS_CONTENT.listDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {exportsState.exports.length === 0 ? (
            <EmptyState
              title={EXPORTS_CONTENT.listEmptyTitle}
              description={EXPORTS_CONTENT.listEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {exportsState.exports.map((exportJob) => (
                <li key={exportJob.exportId}>
                  <ExportCard exportJob={exportJob} onDownload={downloadExport} />
                </li>
              ))}
            </ul>
          )}
          {exportsState.loadMoreError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2 text-meta font-medium text-danger"
            >
              <span>{`${EXPORTS_CONTENT.loadMoreErrorPrefix}${exportsState.loadMoreError}`}</span>
              <Button
                type="button"
                variant="secondary"
                disabled={exportsState.loadingMore}
                onClick={() => {
                  void exportsState.loadMore();
                }}
              >
                {EXPORTS_CONTENT.retryLabel}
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
                  ? EXPORTS_CONTENT.loadMorePendingLabel
                  : EXPORTS_CONTENT.loadMoreLabel}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
