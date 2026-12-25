"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { MediaImage } from "@/features/media/components/media-image";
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
  portraitMediaId: string | null;
  cardImageMediaId: string | null;
  disabled?: boolean;
  onMediaChange: (kind: MemberImageKind, mediaId: string | null) => void;
};

/**
 * Optional profile image selection for member creation using existing
 * Family-wide profile media from the visible library. Uploads need an existing
 * member context, so uploading/replacing images remains on the profile page.
 */
export function MemberCreateImageFields({
  familyId,
  portraitMediaId,
  cardImageMediaId,
  disabled = false,
  onMediaChange,
}: MemberCreateImageFieldsProps) {
  const [pickerKind, setPickerKind] = useState<MemberImageKind | null>(null);
  const content = MEMBER_MANAGEMENT_CONTENT.createImages;
  const mediaIds: Record<MemberImageKind, string | null> = {
    portrait: portraitMediaId,
    cardImage: cardImageMediaId,
  };

  return (
    <fieldset className="flex flex-col gap-4 border-t border-gold-soft/60 pt-4">
      <legend className="flex flex-col gap-0.5">
        <span className="font-serif text-h3 font-semibold text-foreground">
          {content.sectionTitle}
        </span>
        <span className="text-meta text-muted">{content.sectionDescription}</span>
      </legend>
      <p className="text-meta text-muted">{content.pickerHint}</p>
      <div className="grid gap-3 md:grid-cols-2">
        {CREATE_IMAGE_SLOTS.map((slot) => {
          const mediaId = mediaIds[slot.kind];
          const selected = Boolean(mediaId);
          const selecting = pickerKind === slot.kind;
          const alt = `${MEMBER_IMAGE_CONTENT.imageAltPrefix}สมาชิกใหม่ (${slot.label})`;
          const placeholder = <CreateImagePlaceholder label={content.placeholderLabel} />;
          return (
            <div
              key={slot.kind}
              role="group"
              aria-label={slot.label}
              className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-background/40 p-3"
            >
              <div className="flex items-start gap-3">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-[20px_20px_8px_8px] border border-gold-soft bg-gold-pale">
                  {mediaId ? (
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
                    {selected ? content.selectedLabel : content.emptyLabel}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  aria-expanded={selecting}
                  onClick={() => setPickerKind(selecting ? null : slot.kind)}
                >
                  {selected ? content.changeAction : content.pickAction}
                </Button>
                {selected ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={disabled}
                    onClick={() => onMediaChange(slot.kind, null)}
                  >
                    {content.clearAction}
                  </Button>
                ) : null}
              </div>
              {selecting ? (
                <MediaLibraryPicker
                  familyId={familyId}
                  onSelect={async (selectedMediaId) => {
                    onMediaChange(slot.kind, selectedMediaId);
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
