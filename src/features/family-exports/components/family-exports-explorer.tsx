"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import { useFamilyExports } from "../hooks/use-family-exports";
import type { DownloadFamilyExportResult, FamilyExportView } from "../types";
import { requestDownloadFamilyExport } from "../utils/request-download-family-export";
import { FamilyExportCard } from "./family-export-card";
import { FamilyExportCreateCard } from "./family-export-create-card";

export function FamilyExportsExplorer({
  familyId,
  initialExports,
}: {
  familyId: string;
  initialExports: readonly FamilyExportView[];
}) {
  const exportsState = useFamilyExports({ familyId, initialExports });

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
        </CardContent>
      </Card>
    </div>
  );
}
