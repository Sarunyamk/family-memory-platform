"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/features/media/components/media-image";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import type { MemberCreateImageUploads } from "../hooks/use-member-create-image-uploads";

export type MemberCreateImageUploadStatusProps = {
  familyId: string;
  images: MemberCreateImageUploads;
};

/**
 * Post-create image upload attention panel: shown only when a duplicate needs
 * an explicit choice or an upload/attach failed and needs retry or skip.
 */
export function MemberCreateImageUploadStatus({
  familyId,
  images,
}: MemberCreateImageUploadStatusProps) {
  const containerRef = useRef<HTMLElement>(null);
  const content = MEMBER_MANAGEMENT_CONTENT.createImages;
  const duplicate = images.pendingDuplicate;

  useEffect(() => {
    containerRef.current?.focus();
  }, [images.uploadPhase]);

  return (
    <section
      ref={containerRef}
      id="member-create-image-upload-status"
      tabIndex={-1}
      aria-label={content.uploadErrorFocusLabel}
      className="flex flex-col gap-3 rounded-2xl border border-gold-soft/70 bg-surface/95 p-3 focus:outline-2 focus:outline-offset-2 focus:outline-focus sm:p-4"
    >
      {images.uploadPhase === "duplicate" && duplicate ? (
        <div
          role="group"
          aria-label={MEMBER_IMAGE_CONTENT.duplicateTitle}
          className="flex flex-col gap-3 rounded-2xl border border-warning/50 bg-warning-soft/30 p-3"
        >
          <div className="flex flex-col gap-0.5">
            <h3 className="font-serif text-label font-semibold text-foreground">
              {MEMBER_IMAGE_CONTENT.duplicateTitle}
            </h3>
            <p className="text-meta text-ink-2">{MEMBER_IMAGE_CONTENT.duplicateDescription}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {duplicate.candidates.map((candidate, index) => {
              const candidateTitle =
                candidate.sourceMetadata.name ?? MEMBER_IMAGE_CONTENT.duplicateCandidateUntitled;
              const candidateAlt = `${candidateTitle} (${index + 1})`;
              return (
                <li
                  key={candidate.mediaId}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-gold-soft/70 bg-surface/90 p-2"
                >
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-gold-soft bg-gold-pale">
                    <MediaImage
                      familyId={familyId}
                      mediaId={candidate.mediaId}
                      variant="thumbnail"
                      alt={candidateAlt}
                      className="h-full w-full object-cover"
                      fallback={
                        <span
                          aria-hidden="true"
                          className="grid h-full w-full place-items-center text-meta text-muted"
                        >
                          รูป
                        </span>
                      }
                      loading="eager"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label font-semibold text-foreground">
                      {candidateTitle}
                    </p>
                    {candidate.sourceMetadata.photoDate ? (
                      <p className="text-meta text-muted">{candidate.sourceMetadata.photoDate}</p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={images.duplicateBusy}
                    aria-label={`${MEMBER_IMAGE_CONTENT.duplicateUseExisting}: ${candidateTitle}`}
                    onClick={() => {
                      void images.resolveDuplicateExisting(candidate.mediaId);
                    }}
                  >
                    {MEMBER_IMAGE_CONTENT.duplicateUseExisting}
                  </Button>
                </li>
              );
            })}
          </ul>
          {images.duplicateError ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {images.duplicateError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={images.duplicateBusy}
              onClick={() => {
                void images.resolveDuplicateUploadNew();
              }}
            >
              {images.duplicateBusy
                ? MEMBER_IMAGE_CONTENT.duplicatePendingLabel
                : MEMBER_IMAGE_CONTENT.duplicateUploadNew}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={images.duplicateBusy}
              onClick={() => {
                void images.cancelDuplicate();
              }}
            >
              {content.duplicateSkipAction}
            </Button>
          </div>
        </div>
      ) : (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-2xl border border-danger/40 bg-danger-soft/40 p-3"
        >
          <div className="flex flex-col gap-0.5">
            <h3 className="font-serif text-label font-semibold text-foreground">
              {content.uploadErrorTitle}
            </h3>
            <p className="text-meta text-ink-2">{content.uploadErrorNote}</p>
          </div>
          <p className="text-meta font-medium text-danger">{images.errorMessage ?? ""}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={images.retryError}>
              {content.retryUploadAction}
            </Button>
            <Button type="button" variant="ghost" onClick={images.skipRemaining}>
              {content.skipRemainingAction}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
