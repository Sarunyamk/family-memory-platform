"use client";

import { Button } from "@/components/ui/button";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { MEMBER_IMAGE_ACCEPT } from "@/features/media/constants/media-ui";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardMediaComposer } from "../hooks/use-board-media-composer";
import type { BoardDetailView, BoardObjectView } from "../types";

export type BoardMediaPanelProps = {
  familyId: string;
  board: BoardDetailView;
  onObjectAdded: (object: BoardObjectView, notice: string) => void;
};

/** Adds image objects from the Family library or a new Board-context upload. */
export function BoardMediaPanel({ familyId, board, onObjectAdded }: BoardMediaPanelProps) {
  const media = useBoardMediaComposer({ familyId, board, onObjectAdded });
  const fileInputId = `board-media-file-${board.boardId}`;
  const duplicate = media.pendingDuplicate;
  const duplicatePendingLabel = BOARDS_CONTENT.mediaDuplicatePending;

  return (
    <section aria-labelledby={`${fileInputId}-heading`} className="our-board-detail-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3
            id={`${fileInputId}-heading`}
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {BOARDS_CONTENT.mediaSectionTitle}
          </h3>
          <p className="text-meta text-ink-2">{BOARDS_CONTENT.mediaSectionDescription}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          aria-expanded={media.panelOpen}
          disabled={media.toggleDisabled}
          onClick={media.togglePanel}
        >
          {media.panelOpen ? BOARDS_CONTENT.mediaAddClose : BOARDS_CONTENT.mediaAddAction}
        </Button>
      </div>
      {media.errorMessage ? (
        <p
          role="alert"
          className="our-notice-reveal mt-3 rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
        >
          {media.errorMessage}
        </p>
      ) : null}
      {media.panelOpen ? (
        <div className="mt-3 flex flex-col gap-3">
          {duplicate ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning-soft/40 p-3">
              <div className="flex flex-col gap-1">
                <p className="font-serif text-label font-semibold text-foreground">
                  {BOARDS_CONTENT.mediaDuplicateTitle}
                </p>
                <p className="text-meta text-ink-2">{BOARDS_CONTENT.mediaDuplicateDescription}</p>
              </div>
              <ul className="flex flex-col gap-2">
                {duplicate.candidates.map((candidate) => {
                  const title =
                    candidate.sourceMetadata.name ?? BOARDS_CONTENT.mediaDuplicateCandidateUntitled;
                  return (
                    <li
                      key={candidate.mediaId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface/90 p-2.5"
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="break-words text-meta font-medium text-foreground">
                          {title}
                        </span>
                        <span className="text-meta text-muted">
                          {`${candidate.width ?? "—"} × ${candidate.height ?? "—"}`}
                        </span>
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={media.duplicateBusy}
                        onClick={() => media.chooseDuplicateExisting(candidate.mediaId)}
                        aria-label={`${BOARDS_CONTENT.mediaDuplicateUseExisting}: ${title}`}
                      >
                        {BOARDS_CONTENT.mediaDuplicateUseExisting}
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  disabled={media.duplicateBusy}
                  onClick={media.chooseDuplicateUploadNew}
                >
                  {media.duplicateBusy
                    ? duplicatePendingLabel
                    : BOARDS_CONTENT.mediaDuplicateUploadNew}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={media.duplicateBusy}
                  onClick={media.cancelDuplicate}
                >
                  {BOARDS_CONTENT.mediaDuplicateCancel}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  aria-expanded={media.showPicker}
                  disabled={media.busy}
                  onClick={media.togglePicker}
                >
                  {BOARDS_CONTENT.mediaLibraryPickAction}
                </Button>
                {media.showPicker ? (
                  <MediaLibraryPicker
                    familyId={familyId}
                    onSelect={media.selectExisting}
                    onClose={media.closePicker}
                  />
                ) : null}
              </div>
              <p className="text-center text-meta text-muted">{BOARDS_CONTENT.mediaOrUpload}</p>
              <div className="flex flex-col gap-3 rounded-2xl border border-gold-soft/70 bg-background/40 p-3">
                <label htmlFor={fileInputId} className="text-label font-medium text-foreground">
                  {BOARDS_CONTENT.mediaUploadLabel}
                </label>
                <input
                  key={media.inputResetToken}
                  id={fileInputId}
                  type="file"
                  accept={MEMBER_IMAGE_ACCEPT}
                  disabled={media.busy}
                  onChange={(event) => media.handleFileChange(event.target.files)}
                  className="block w-full text-meta text-ink-2 file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-primary file:px-4 file:text-label file:font-semibold file:text-primary-foreground hover:file:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
                />
                <p className="text-meta text-muted">{BOARDS_CONTENT.mediaUploadHint}</p>
                {media.selectedFile ? (
                  <p className="break-all text-meta font-medium text-foreground">
                    {`${BOARDS_CONTENT.mediaSelectedFilePrefix}${media.selectedFile.name}`}
                  </p>
                ) : null}
                <label className="flex items-start gap-2.5 text-meta text-ink-2">
                  <input
                    type="checkbox"
                    checked={media.consentAttestation}
                    disabled={media.busy}
                    onChange={(event) => media.handleConsentChange(event.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                  />
                  <span>{BOARDS_CONTENT.mediaConsentLabel}</span>
                </label>
                <label className="flex items-start gap-2.5 text-meta text-ink-2">
                  <input
                    type="checkbox"
                    checked={media.aiGenerated}
                    disabled={media.busy}
                    onChange={(event) => media.handleAiGeneratedChange(event.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                  />
                  <span>{BOARDS_CONTENT.mediaAiLabel}</span>
                </label>
                {media.phaseLabel ? (
                  <p role="status" className="text-meta font-medium text-primary">
                    {media.phaseLabel}
                  </p>
                ) : null}
                <div>
                  <Button
                    type="button"
                    variant="primary"
                    disabled={media.busy}
                    onClick={media.submitUpload}
                  >
                    {BOARDS_CONTENT.mediaSubmitAction}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
