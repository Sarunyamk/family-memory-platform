"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MEMBER_IMAGE_ACCEPT } from "@/features/media/constants/media-ui";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { MediaImage } from "@/features/media/components/media-image";
import type { MemberCreateImageUploads } from "../hooks/use-member-create-image-uploads";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import type { MemberImageKind } from "../types";

type CreateImageSlot = {
  kind: MemberImageKind;
  label: string;
  description: string;
};

const CREATE_IMAGE_SLOTS: readonly CreateImageSlot[] = [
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

function CreateImagePlaceholder({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale font-serif text-label font-semibold text-foreground"
    >
      {label}
    </span>
  );
}

export type MemberCreateImageFieldsProps = {
  familyId: string;
  images: MemberCreateImageUploads;
  canUploadNewImages?: boolean;
  disabled?: boolean;
};

/**
 * Optional profile image selection for member creation: reuse existing Family
 * profile media from the visible library, or select a new file that uploads
 * immediately after the Member is created.
 */
export function MemberCreateImageFields({
  familyId,
  images,
  canUploadNewImages = true,
  disabled = false,
}: MemberCreateImageFieldsProps) {
  const [pickerKind, setPickerKind] = useState<MemberImageKind | null>(null);
  const content = MEMBER_MANAGEMENT_CONTENT.createImages;

  return (
    <fieldset className="flex flex-col gap-4 border-t border-gold-soft/60 pt-4">
      <legend className="flex flex-col gap-0.5">
        <span className="font-serif text-h3 font-semibold text-foreground">
          {content.sectionTitle}
        </span>
        <span className="text-meta text-muted">{content.sectionDescription}</span>
      </legend>
      <p className="text-meta text-muted">{content.pickerHint}</p>
      {canUploadNewImages ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-gold-soft/60 bg-background/40 p-3">
          <p className="text-meta text-muted">{content.uploadHint}</p>
          <label className="flex items-start gap-2.5 text-meta text-ink-2">
            <input
              id="member-create-image-consent"
              type="checkbox"
              checked={images.consentAttestation}
              disabled={disabled}
              aria-invalid={images.consentError ? true : undefined}
              aria-describedby={
                images.consentError ? "member-create-image-consent-error" : undefined
              }
              onChange={(event) => images.setConsentAttestation(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>{MEMBER_IMAGE_CONTENT.consentLabel}</span>
          </label>
          {images.consentError ? (
            <p
              id="member-create-image-consent-error"
              role="alert"
              className="text-meta font-medium text-danger"
            >
              {images.consentError}
            </p>
          ) : null}
          <label className="flex items-start gap-2.5 text-meta text-ink-2">
            <input
              id="member-create-image-ai"
              type="checkbox"
              checked={images.aiGenerated}
              disabled={disabled}
              onChange={(event) => images.setAiGenerated(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>{MEMBER_IMAGE_CONTENT.aiLabel}</span>
          </label>
        </div>
      ) : (
        <p className="rounded-xl border border-gold-soft/70 bg-gold-pale/40 px-3 py-2 text-meta text-ink-2">
          {content.uploadUnavailableNote}
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {CREATE_IMAGE_SLOTS.map((slot) => {
          const previewUrl = images.previewUrls[slot.kind];
          const mediaId = images.libraryMediaIds[slot.kind];
          const pendingUpload = Boolean(previewUrl);
          const selected = pendingUpload || Boolean(mediaId);
          const selecting = pickerKind === slot.kind;
          const inputId = `member-create-image-file-${slot.kind}`;
          const error = images.selectionErrors[slot.kind];
          const alt = `${MEMBER_IMAGE_CONTENT.imageAltPrefix}สมาชิกใหม่ (${slot.label})`;
          const placeholder = <CreateImagePlaceholder label={content.placeholderLabel} />;
          const statusLabel = pendingUpload
            ? content.uploadSelectedLabel
            : selected
              ? content.selectedLabel
              : content.emptyLabel;
          return (
            <div
              key={slot.kind}
              role="group"
              aria-label={slot.label}
              className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/40 p-3"
            >
              <div className="flex items-start gap-3">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-[20px_20px_8px_8px] border border-gold-soft bg-gold-pale">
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
                      selected ? "text-meta font-medium text-success" : "text-meta text-muted"
                    }
                  >
                    {statusLabel}
                  </p>
                </div>
              </div>
              {canUploadNewImages ? (
                <input
                  id={inputId}
                  type="file"
                  accept={MEMBER_IMAGE_ACCEPT}
                  className="hidden"
                  disabled={disabled}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    images.selectFile(slot.kind, input.files?.[0] ?? null);
                    input.value = "";
                  }}
                />
              ) : null}
              <div className="flex flex-wrap gap-2">
                {canUploadNewImages ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={disabled}
                    onClick={() => document.getElementById(inputId)?.click()}
                  >
                    {pendingUpload ? content.changeUploadAction : content.uploadAction}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  aria-expanded={selecting}
                  onClick={() => setPickerKind(selecting ? null : slot.kind)}
                >
                  {mediaId ? content.changeAction : content.pickAction}
                </Button>
                {selected ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={disabled}
                    onClick={() => images.clearKind(slot.kind)}
                  >
                    {content.clearAction}
                  </Button>
                ) : null}
              </div>
              {error ? (
                <p role="alert" className="text-meta font-medium text-danger">
                  {error}
                </p>
              ) : null}
              {selecting ? (
                <MediaLibraryPicker
                  familyId={familyId}
                  onSelect={async (selectedMediaId) => {
                    images.selectLibraryMedia(slot.kind, selectedMediaId);
                    setPickerKind(null);
                    return true;
                  }}
                  onClose={() => setPickerKind(null)}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="text-meta text-muted">{content.uploadLaterNote}</p>
    </fieldset>
  );
}
