"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterChip } from "@/components/ui/filter-chip";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_PDF_CONTENT } from "../constants/tree-pdf-content";
import { useTreePdfExport } from "../hooks/use-tree-pdf-export";
import type { TreePdfExportScope } from "../types";
import { formatThaiDigits } from "../utils/format-thai-digits";
import { saveTreePdfPreview } from "../utils/save-tree-pdf-preview";

export type TreePdfExportPanelProps = {
  familyId: string;
  activeGroupId: string | null;
  activeGroupName: string | null;
  generationValues: readonly number[];
  branchRootConfigured: boolean;
};

const SCOPE_OPTIONS: ReadonlyArray<{ value: TreePdfExportScope; label: string }> = [
  { value: "whole", label: TREE_PDF_CONTENT.scopeWholeLabel },
  { value: "branch", label: TREE_PDF_CONTENT.scopeBranchLabel },
  { value: "generation_range", label: TREE_PDF_CONTENT.scopeGenerationRangeLabel },
];

export function TreePdfExportPanel(props: TreePdfExportPanelProps) {
  const state = useTreePdfExport({
    familyId: props.familyId,
    activeGroupId: props.activeGroupId,
    generationValues: props.generationValues,
  });
  const scopeNote =
    state.scope === "whole"
      ? TREE_PDF_CONTENT.exportPanelScopeNoteWhole
      : state.scope === "branch"
        ? TREE_PDF_CONTENT.exportPanelScopeNoteBranch
        : TREE_PDF_CONTENT.exportPanelScopeNoteGeneration;
  const branchHint = props.activeGroupId
    ? `${TREE_PDF_CONTENT.exportPanelBranchHintGroup}${props.activeGroupName ?? ""}`
    : TREE_PDF_CONTENT.exportPanelBranchHintFamily;
  const errorNotice = state.errorMessage ? (
    <div
      role="alert"
      className="our-notice-reveal flex flex-col gap-2 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
    >
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{TREE_PDF_CONTENT.exportPanelErrorTitle}</p>
        <p>{state.errorMessage}</p>
      </div>
      {state.createdExportId ? (
        <div>
          <Button
            type="button"
            variant="secondary"
            disabled={state.pending}
            onClick={() => {
              void state.retryPreviewDownload();
            }}
          >
            {TREE_PDF_CONTENT.exportPanelRetryDownloadLabel}
          </Button>
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{TREE_PDF_CONTENT.exportPanelTitle}</CardTitle>
        <CardDescription>{TREE_PDF_CONTENT.exportPanelDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {state.preview ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-serif text-h3 font-semibold text-foreground">
                  {TREE_PDF_CONTENT.exportPanelPreviewTitle}
                </h3>
                <p className="text-meta text-muted">
                  {`${TREE_PDF_CONTENT.exportPanelPreviewSizePrefix}${state.preview.fileSizeLabel}`}
                </p>
              </div>
              <Button type="button" onClick={() => saveTreePdfPreview(state.preview)}>
                {TREE_PDF_CONTENT.exportPanelSaveLabel}
              </Button>
            </div>
            <p className="text-meta text-ink-2">{TREE_PDF_CONTENT.exportPanelPreviewDescription}</p>
            <iframe
              title={TREE_PDF_CONTENT.exportPanelPreviewIframeTitle}
              src={state.preview.blobUrl}
              className="h-[360px] w-full rounded-lg border border-border bg-surface sm:h-[480px]"
            />
            <p className="text-meta text-muted">{TREE_PDF_CONTENT.exportPanelActiveSlotNote}</p>
          </div>
        ) : state.resumableExportId ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="font-serif text-h3 font-semibold text-foreground">
                {TREE_PDF_CONTENT.exportPanelResumeTitle}
              </h3>
              <p className="text-meta text-ink-2">
                {TREE_PDF_CONTENT.exportPanelResumeDescription}
              </p>
            </div>
            {errorNotice}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <Button
                type="button"
                disabled={state.pending}
                onClick={() => {
                  void state.resumeSavedPreview();
                }}
              >
                {state.pending
                  ? TREE_PDF_CONTENT.exportPanelResumePendingLabel
                  : TREE_PDF_CONTENT.exportPanelResumeLabel}
              </Button>
              <p className="text-meta text-muted">{TREE_PDF_CONTENT.exportPanelActiveSlotNote}</p>
            </div>
          </div>
        ) : (
          <>
            <div
              role="group"
              aria-label={TREE_PDF_CONTENT.exportPanelScopeLabel}
              className="flex flex-col gap-2"
            >
              <p className="text-meta font-medium text-muted">
                {TREE_PDF_CONTENT.exportPanelScopeLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                {SCOPE_OPTIONS.map((option) => (
                  <FilterChip
                    key={option.value}
                    pressed={state.scope === option.value}
                    onClick={() => state.setScope(option.value)}
                    disabled={state.pending}
                  >
                    {option.label}
                  </FilterChip>
                ))}
              </div>
            </div>
            {state.scope === "branch" ? (
              <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-meta text-ink-2">
                {branchHint}
                {props.branchRootConfigured
                  ? ""
                  : ` · ${TREE_PDF_CONTENT.exportPanelBranchRootUnset}`}
              </p>
            ) : null}
            {state.scope === "generation_range" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-meta font-medium text-muted">
                  {TREE_PDF_CONTENT.exportPanelGenerationFromLabel}
                  <select
                    aria-label={TREE_PDF_CONTENT.exportPanelGenerationFromLabel}
                    value={state.generationFrom}
                    onChange={(event) => state.setGenerationFrom(Number(event.target.value))}
                    disabled={state.pending}
                    className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "pr-8")}
                  >
                    {state.generationValues.map((value) => (
                      <option key={value} value={value}>
                        {`${TREE_PDF_CONTENT.generationPrefix}${formatThaiDigits(value)}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-meta font-medium text-muted">
                  {TREE_PDF_CONTENT.exportPanelGenerationToLabel}
                  <select
                    aria-label={TREE_PDF_CONTENT.exportPanelGenerationToLabel}
                    value={state.generationTo}
                    onChange={(event) => state.setGenerationTo(Number(event.target.value))}
                    disabled={state.pending}
                    className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "pr-8")}
                  >
                    {state.generationValues.map((value) => (
                      <option key={value} value={value}>
                        {`${TREE_PDF_CONTENT.generationPrefix}${formatThaiDigits(value)}`}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}
            <p className="text-meta text-ink-2">{scopeNote}</p>
            {errorNotice}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <Button
                type="button"
                disabled={state.pending}
                onClick={() => {
                  void state.createPreview();
                }}
              >
                {state.pending
                  ? TREE_PDF_CONTENT.exportPanelCreatePendingLabel
                  : TREE_PDF_CONTENT.exportPanelCreateLabel}
              </Button>
              <p className="text-meta text-muted">{TREE_PDF_CONTENT.exportPanelActiveSlotNote}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
