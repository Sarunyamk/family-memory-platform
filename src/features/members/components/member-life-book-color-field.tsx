"use client";

import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import { resolveLifeBookColorPreview } from "../utils/life-book-color";

export type MemberLifeBookColorFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

const PREVIEW_STYLE_PROPERTY = "--life-color-preview";

/**
 * Optional Life Book cover color picker: native color input + #RRGGBB text
 * input + live mini-book preview that explains the automatic text tone.
 */
export function MemberLifeBookColorField({
  value,
  onChange,
  error,
  disabled = false,
}: MemberLifeBookColorFieldProps) {
  const content = MEMBER_MANAGEMENT_CONTENT.lifeBookColor;
  const preview = resolveLifeBookColorPreview(value);
  const toneMessage =
    preview.tone === "dark"
      ? content.previewToneDark
      : preview.tone === "light"
        ? content.previewToneLight
        : content.previewAutoNote;
  const previewStyle = preview.hex
    ? ({ [PREVIEW_STYLE_PROPERTY]: preview.hex } as CSSProperties)
    : undefined;
  const clearDisabled = disabled || value.trim().length === 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="member-profile-life-book-color-picker"
              className="text-label font-medium text-foreground"
            >
              {content.pickerLabel}
            </label>
            <input
              id="member-profile-life-book-color-picker"
              type="color"
              className="our-life-color-picker"
              value={preview.pickerValue}
              onChange={(event) => onChange(event.target.value)}
              disabled={disabled}
            />
          </div>
          <div className="flex min-w-[180px] flex-1 flex-col gap-1.5">
            <label
              htmlFor="member-profile-life-book-color"
              className="text-label font-medium text-foreground"
            >
              {content.hexLabel}
            </label>
            <input
              id="member-profile-life-book-color"
              type="text"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={content.hexPlaceholder}
              maxLength={7}
              autoComplete="off"
              spellCheck={false}
              disabled={disabled}
              className={joinClassNames(
                TEXT_FIELD_INPUT_CLASSES,
                error ? "border-danger" : "border-input-border",
                "font-mono uppercase",
              )}
              aria-invalid={error ? true : undefined}
              aria-describedby={
                error
                  ? "member-profile-life-book-color-error"
                  : "member-profile-life-book-color-hint"
              }
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={clearDisabled}
            onClick={() => onChange("")}
          >
            {content.clearAction}
          </Button>
        </div>
        {error ? (
          <p
            id="member-profile-life-book-color-error"
            role="alert"
            className="text-meta font-medium text-danger"
          >
            {error}
          </p>
        ) : (
          <p id="member-profile-life-book-color-hint" className="text-meta text-muted">
            {content.hexHint}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <div
          className="our-life-color-preview"
          role="img"
          aria-label={content.previewLabel}
          data-custom={preview.isCustom ? "true" : "false"}
          data-tone={preview.tone ?? undefined}
          style={previewStyle}
        >
          <span className="our-life-color-preview-spine" aria-hidden="true" />
          <span className="our-life-color-preview-cover" aria-hidden="true">
            <span className="our-life-color-preview-eyebrow">{content.previewEyebrow}</span>
            <span className="our-life-color-preview-title">{content.previewTitle}</span>
            <span className="our-life-color-preview-badge">
              {preview.isCustom ? content.previewCustomBadge : content.previewAutoBadge}
            </span>
          </span>
        </div>
        <p className="text-meta text-muted">{toneMessage}</p>
      </div>
    </div>
  );
}
