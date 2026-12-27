"use client";

import Image from "next/image";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { VerifiedNotice } from "@/components/motion/verified-notice";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { MEMBER_IMAGE_ACCEPT } from "@/features/media/constants/media-ui";
import { MediaImage } from "@/features/media/components/media-image";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import { useMemberImageManager } from "../hooks/use-member-image-manager";
import type { MemberImageKind } from "../types";
import { isMemberImageArrivalActive } from "../utils/is-member-image-arrival-active";

const IMAGE_SLOTS: ReadonlyArray<{
  kind: MemberImageKind;
  label: string;
  description: string;
}> = [
  {
    kind: "portrait",
    label: MEMBER_IMAGE_CONTENT.portraitLabel,
    description: MEMBER_IMAGE_CONTENT.portraitDescription,
  },
  {
    kind: "cardImage",
    label: MEMBER_IMAGE_CONTENT.cardImageLabel,
    description: MEMBER_IMAGE_CONTENT.cardImageDescription,
  },
];

export type MemberImageManagerProps = {
  familyId: string;
  memberId: string;
  memberName: string;
  initial: string;
  profileRevision: number;
  portraitMediaId: string | null;
  cardImageMediaId: string | null;
};

/** Profile image editor for owners/custodians/helpers: upload, replace, clear. */
export function MemberImageManager({
  familyId,
  memberId,
  memberName,
  initial,
  profileRevision,
  portraitMediaId,
  cardImageMediaId,
}: MemberImageManagerProps) {
  const manager = useMemberImageManager({
    familyId,
    memberId,
    profileRevision,
    portraitMediaId,
    cardImageMediaId,
  });

  return (
    <section
      aria-labelledby="member-image-manager-heading"
      className="flex flex-col gap-4 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id="member-image-manager-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {MEMBER_IMAGE_CONTENT.sectionTitle}
          </h2>
          <p className="text-body text-ink-2">{MEMBER_IMAGE_CONTENT.sectionDescription}</p>
        </div>
        <AtteeMascot size="sm" state={manager.mascotState} className="h-20 w-auto" />
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-gold-soft/60 bg-background/40 p-3">
        <label className="flex items-start gap-2.5 text-meta text-ink-2">
          <input
            type="checkbox"
            checked={manager.consentAttestation}
            disabled={manager.busy}
            onChange={(event) => manager.setConsentAttestation(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-primary"
          />
          <span>{MEMBER_IMAGE_CONTENT.consentLabel}</span>
        </label>
        <label className="flex items-start gap-2.5 text-meta text-ink-2">
          <input
            type="checkbox"
            checked={manager.aiGenerated}
            disabled={manager.busy}
            onChange={(event) => manager.setAiGenerated(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-primary"
          />
          <span>{MEMBER_IMAGE_CONTENT.aiLabel}</span>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-meta text-muted">{MEMBER_IMAGE_CONTENT.readonlyNote}</p>
        <ButtonLink href={`/families/${familyId}/media`} variant="ghost">
          {MEMBER_IMAGE_CONTENT.libraryManageLinkLabel}
        </ButtonLink>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {IMAGE_SLOTS.map((slot) => {
          const previewUrl = manager.previewByKind[slot.kind];
          const mediaId = manager.mediaIds[slot.kind];
          const hasImage = Boolean(previewUrl || mediaId);
          const confirming = manager.confirmDeleteKind === slot.kind;
          const slotBusy = manager.busy && manager.pendingKind === slot.kind;
          const arrived = isMemberImageArrivalActive({
            arrivedKind: manager.arrivedKind,
            kind: slot.kind,
            hasImage,
          });
          const duplicate =
            manager.pendingDuplicate?.kind === slot.kind ? manager.pendingDuplicate : null;
          const inputId = `member-image-file-${slot.kind}`;
          const alt = `${MEMBER_IMAGE_CONTENT.imageAltPrefix} ${memberName} (${slot.label})`;
          const placeholder = (
            <span
              aria-hidden="true"
              className="grid h-full w-full place-items-center bg-gold-pale font-serif text-h2 font-semibold text-foreground"
            >
              {initial}
            </span>
          );
          const busyLabel =
            manager.phase === "uploading"
              ? MEMBER_IMAGE_CONTENT.uploadingMessage
              : manager.phase === "duplicate"
                ? MEMBER_IMAGE_CONTENT.duplicatePendingLabel
                : MEMBER_IMAGE_CONTENT.savingMessage;

          return (
            <div
              key={slot.kind}
              className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/40 p-3"
            >
              <div className="flex items-start gap-3">
                <div
                  className={joinClassNames(
                    "relative h-24 w-20 shrink-0 overflow-hidden rounded-[20px_20px_8px_8px] border border-gold-soft bg-gold-pale",
                    arrived && "member-image-polaroid",
                  )}
                  data-image-arrival={arrived ? "polaroid" : undefined}
                >
                  {previewUrl ? (
                    <Image
                      src={previewUrl}
                      alt={alt}
                      fill
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : mediaId ? (
                    <MediaImage
                      familyId={familyId}
                      mediaId={mediaId}
                      variant="preview"
                      alt={alt}
                      className="h-full w-full object-cover"
                      fallback={placeholder}
                      loading="eager"
                    />
                  ) : (
                    placeholder
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="font-serif text-h3 font-semibold text-foreground">{slot.label}</h3>
                  <p className="text-meta text-muted">{slot.description}</p>
                  <p
                    className={
                      hasImage ? "text-meta font-medium text-success" : "text-meta text-muted"
                    }
                  >
                    {hasImage
                      ? MEMBER_IMAGE_CONTENT.hasImageLabel
                      : MEMBER_IMAGE_CONTENT.noImageLabel}
                  </p>
                </div>
              </div>
              <input
                id={inputId}
                type="file"
                accept={MEMBER_IMAGE_ACCEPT}
                className="hidden"
                onChange={(event) => manager.selectFiles(slot.kind, event.currentTarget.files)}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={manager.busy}
                  onClick={() => document.getElementById(inputId)?.click()}
                >
                  {slotBusy
                    ? busyLabel
                    : hasImage
                      ? MEMBER_IMAGE_CONTENT.replaceAction
                      : MEMBER_IMAGE_CONTENT.uploadAction}
                </Button>
                {confirming ? null : (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={manager.busy}
                    aria-expanded={manager.pickerKind === slot.kind}
                    onClick={() => manager.openPicker(slot.kind)}
                  >
                    {MEMBER_IMAGE_CONTENT.libraryButtonLabel}
                  </Button>
                )}
                {hasImage && confirming ? (
                  <>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={manager.busy}
                      onClick={() => {
                        void manager.confirmRemove(slot.kind);
                      }}
                    >
                      {MEMBER_IMAGE_CONTENT.confirmRemoveAction}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={manager.busy}
                      onClick={manager.cancelRemove}
                    >
                      {MEMBER_IMAGE_CONTENT.cancelRemoveAction}
                    </Button>
                  </>
                ) : hasImage ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={manager.busy}
                    onClick={() => manager.requestRemove(slot.kind)}
                  >
                    {MEMBER_IMAGE_CONTENT.removeAction}
                  </Button>
                ) : null}
              </div>
              {confirming ? (
                <p className="text-meta text-danger">{MEMBER_IMAGE_CONTENT.removeConfirmMessage}</p>
              ) : null}
              {duplicate ? (
                <div
                  role="group"
                  aria-label={MEMBER_IMAGE_CONTENT.duplicateTitle}
                  className="flex flex-col gap-3 rounded-2xl border border-warning/50 bg-warning-soft/30 p-3"
                >
                  <div className="flex flex-col gap-0.5">
                    <h4 className="font-serif text-label font-semibold text-foreground">
                      {MEMBER_IMAGE_CONTENT.duplicateTitle}
                    </h4>
                    <p className="text-meta text-ink-2">
                      {MEMBER_IMAGE_CONTENT.duplicateDescription}
                    </p>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {duplicate.candidates.map((candidate, index) => {
                      const candidateTitle =
                        candidate.sourceMetadata.name ??
                        MEMBER_IMAGE_CONTENT.duplicateCandidateUntitled;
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
                              <p className="text-meta text-muted">
                                {candidate.sourceMetadata.photoDate}
                              </p>
                            ) : null}
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={manager.duplicateBusy}
                            aria-label={`${MEMBER_IMAGE_CONTENT.duplicateUseExisting}: ${candidateTitle}`}
                            onClick={() => {
                              void manager.chooseDuplicateExisting(candidate.mediaId);
                            }}
                          >
                            {MEMBER_IMAGE_CONTENT.duplicateUseExisting}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      disabled={manager.duplicateBusy}
                      onClick={() => {
                        void manager.chooseDuplicateUploadNew();
                      }}
                    >
                      {manager.duplicateBusy
                        ? MEMBER_IMAGE_CONTENT.duplicatePendingLabel
                        : MEMBER_IMAGE_CONTENT.duplicateUploadNew}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={manager.duplicateBusy}
                      onClick={() => {
                        void manager.cancelDuplicate();
                      }}
                    >
                      {MEMBER_IMAGE_CONTENT.duplicateCancel}
                    </Button>
                  </div>
                </div>
              ) : null}
              {manager.pickerKind === slot.kind ? (
                <MediaLibraryPicker
                  familyId={familyId}
                  onSelect={(mediaId) => manager.useLibraryImage(slot.kind, mediaId)}
                  onClose={manager.closePicker}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      {manager.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <span>{manager.errorMessage}</span>
          <Button type="button" variant="secondary" onClick={manager.refreshLatest}>
            {MEMBER_IMAGE_CONTENT.refreshLatestLabel}
          </Button>
        </div>
      ) : null}
      {manager.message ? (
        <VerifiedNotice
          message={manager.message}
          className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5"
        />
      ) : null}
    </section>
  );
}
