"use client";

import { VerifiedNotice } from "@/components/motion/verified-notice";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { MediaImage } from "@/features/media/components/media-image";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import {
  useMemoryDraftMetadataForm,
  type DraftMetadataValues,
} from "../hooks/use-memory-draft-metadata-form";
import { useState } from "react";
import type { MemoryMemberOption } from "../types";
import type { MemoryCreateGroupOption } from "../types";

const CATEGORY_OPTIONS = [
  { value: "family_activities", label: MEMORIES_CONTENT.createCategoryFamilyActivities },
  { value: "travel", label: MEMORIES_CONTENT.createCategoryTravel },
  { value: "special_occasions", label: MEMORIES_CONTENT.createCategorySpecialOccasions },
  { value: "daily_life", label: MEMORIES_CONTENT.createCategoryDailyLife },
  { value: "other", label: MEMORIES_CONTENT.createCategoryOther },
] as const;

const THEME_OPTIONS = [
  { value: "photo_book", label: MEMORIES_CONTENT.createThemePhotoBook },
  { value: "polaroid", label: MEMORIES_CONTENT.createThemePolaroid },
  { value: "simple", label: MEMORIES_CONTENT.createThemeSimple },
] as const;

const FORMAT_OPTIONS = [
  { value: "album", label: MEMORIES_CONTENT.createFormatAlbum },
  { value: "scene", label: MEMORIES_CONTENT.createFormatScene },
] as const;

export type MemoryDraftMetadataFormProps = {
  familyId: string;
  memoryId: string;
  expectedDraftRevision: number;
  initialValues: DraftMetadataValues & { tagMemberIds: readonly string[] };
  members: readonly MemoryMemberOption[];
  groups: readonly MemoryCreateGroupOption[];
};

export function MemoryDraftMetadataForm({
  familyId,
  memoryId,
  expectedDraftRevision,
  initialValues,
  members,
  groups,
}: MemoryDraftMetadataFormProps) {
  const control = useMemoryDraftMetadataForm({
    familyId,
    memoryId,
    expectedDraftRevision,
    initialValues,
  });
  const precision = control.values.eventPrecision;
  const needsYear = precision !== "unknown";
  const needsMonth = precision === "month" || precision === "day";
  const needsDay = precision === "day";
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const coverMediaId = control.values.coverMediaId;

  return (
    <section
      aria-labelledby="memory-draft-edit-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="memory-draft-edit-heading"
          className="font-serif text-h2 font-semibold text-foreground"
        >
          {MEMORIES_CONTENT.draftEditTitle}
        </h2>
        <p className="text-meta text-muted">{MEMORIES_CONTENT.draftEditNote}</p>
      </div>
      {control.noticeMessage ? (
        <VerifiedNotice
          message={control.noticeMessage}
          className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5"
        />
      ) : null}
      {control.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger-soft/40 px-3 py-2.5"
        >
          <p className="text-meta font-medium text-danger">{control.errorMessage}</p>
          <Button
            type="button"
            variant="secondary"
            disabled={control.saving}
            onClick={control.refreshLatest}
          >
            {MEMORIES_CONTENT.conflictRefresh}
          </Button>
        </div>
      ) : null}
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void control.submit();
        }}
      >
        <TextField
          id="memory-draft-title"
          label={MEMORIES_CONTENT.createTitleLabel}
          maxLength={120}
          value={control.values.title}
          onChange={(event) => control.setField("title", event.target.value)}
        />
        <TextAreaField
          id="memory-draft-description"
          label={MEMORIES_CONTENT.createDescriptionLabel}
          rows={3}
          maxLength={2000}
          value={control.values.description}
          onChange={(event) => control.setField("description", event.target.value)}
        />
        <div className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:p-4">
          <label
            htmlFor="memory-draft-event-precision"
            className="text-label font-medium text-foreground"
          >
            {MEMORIES_CONTENT.createEventDateLabel}
          </label>
          <select
            id="memory-draft-event-precision"
            className={TEXT_FIELD_INPUT_CLASSES}
            value={precision}
            onChange={(event) => control.setField("eventPrecision", event.target.value)}
          >
            <option value="unknown">{MEMORIES_CONTENT.createEventDateUnknown}</option>
            <option value="year">{MEMORIES_CONTENT.createEventDateYear}</option>
            <option value="month">{MEMORIES_CONTENT.createEventDateMonth}</option>
            <option value="day">{MEMORIES_CONTENT.createEventDateDay}</option>
          </select>
          {needsYear ? (
            <TextField
              id="memory-draft-event-year"
              label={MEMORIES_CONTENT.createYearLabel}
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              value={control.values.eventYear}
              onChange={(event) => control.setField("eventYear", event.target.value)}
            />
          ) : null}
          {needsMonth ? (
            <TextField
              id="memory-draft-event-month"
              label={MEMORIES_CONTENT.createMonthLabel}
              type="number"
              inputMode="numeric"
              min={1}
              max={12}
              value={control.values.eventMonth}
              onChange={(event) => control.setField("eventMonth", event.target.value)}
            />
          ) : null}
          {needsDay ? (
            <TextField
              id="memory-draft-event-day"
              label={MEMORIES_CONTENT.createDayLabel}
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={control.values.eventDay}
              onChange={(event) => control.setField("eventDay", event.target.value)}
            />
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="memory-draft-category"
              className="text-label font-medium text-foreground"
            >
              {MEMORIES_CONTENT.createCategoryLabel}
            </label>
            <select
              id="memory-draft-category"
              className={TEXT_FIELD_INPUT_CLASSES}
              value={control.values.category}
              onChange={(event) => control.setField("category", event.target.value)}
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="memory-draft-theme" className="text-label font-medium text-foreground">
              {MEMORIES_CONTENT.createThemeLabel}
            </label>
            <select
              id="memory-draft-theme"
              className={TEXT_FIELD_INPUT_CLASSES}
              value={control.values.theme}
              onChange={(event) => control.setField("theme", event.target.value)}
            >
              {THEME_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="memory-draft-format" className="text-label font-medium text-foreground">
              {MEMORIES_CONTENT.createFormatLabel}
            </label>
            <select
              id="memory-draft-format"
              className={TEXT_FIELD_INPUT_CLASSES}
              value={control.values.format}
              onChange={(event) => control.setField("format", event.target.value)}
            >
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="memory-draft-audience" className="text-label font-medium text-foreground">
            {MEMORIES_CONTENT.createAudienceLabel}
          </label>
          <select
            id="memory-draft-audience"
            className={TEXT_FIELD_INPUT_CLASSES}
            value={control.values.audienceGroupId}
            onChange={(event) => control.setField("audienceGroupId", event.target.value)}
          >
            <option value="">{MEMORIES_CONTENT.createAudienceFamily}</option>
            {groups.map((group) => (
              <option key={group.groupId} value={group.groupId}>
                {group.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:p-4">
          <p className="text-label font-medium text-foreground">
            {MEMORIES_CONTENT.draftCoverLabel}
          </p>
          {coverMediaId ? (
            <div className="relative aspect-[4/3] w-full max-w-sm overflow-hidden rounded-lg border border-gold-soft bg-gold-pale/60">
              <MediaImage
                familyId={familyId}
                mediaId={coverMediaId}
                variant="preview"
                alt={MEMORIES_CONTENT.draftCoverLabel}
                className="h-full w-full object-cover"
                fallback={<span />}
              />
            </div>
          ) : (
            <p className="text-meta text-muted">{MEMORIES_CONTENT.draftCoverNone}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => setShowCoverPicker(true)}>
              {MEMORIES_CONTENT.draftCoverChoose}
            </Button>
            {coverMediaId ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => control.setField("coverMediaId", "")}
              >
                {MEMORIES_CONTENT.draftCoverClear}
              </Button>
            ) : null}
          </div>
          {showCoverPicker ? (
            <MediaLibraryPicker
              familyId={familyId}
              onSelect={async (mediaId) => {
                control.setField("coverMediaId", mediaId);
                setShowCoverPicker(false);
                return true;
              }}
              onClose={() => setShowCoverPicker(false)}
            />
          ) : null}
        </div>
        <fieldset className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:p-4">
          <legend className="px-1 text-label font-medium text-foreground">
            {MEMORIES_CONTENT.draftTagsLabel}
          </legend>
          <p className="text-meta text-muted">{MEMORIES_CONTENT.draftTagsHint}</p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {members.map((member) => (
              <li key={member.memberId}>
                <label
                  htmlFor={`memory-draft-tag-${member.memberId}`}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-2 text-body text-foreground hover:bg-gold-pale/50"
                >
                  <input
                    id={`memory-draft-tag-${member.memberId}`}
                    type="checkbox"
                    className="size-5 accent-primary"
                    checked={control.tagMemberIds.includes(member.memberId)}
                    onChange={() => control.toggleTag(member.memberId)}
                  />
                  <span>{member.nickname}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="secondary" disabled={control.saving}>
            {control.saving ? MEMORIES_CONTENT.draftEditSaving : MEMORIES_CONTENT.draftEditSave}
          </Button>
        </div>
      </form>
    </section>
  );
}
