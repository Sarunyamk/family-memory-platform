"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { useMemoryCreateForm } from "../hooks/use-memory-create-form";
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

export type MemoryCreateFormProps = {
  familyId: string;
  groups: readonly MemoryCreateGroupOption[];
};

export function MemoryCreateForm({ familyId, groups }: MemoryCreateFormProps) {
  const control = useMemoryCreateForm({ familyId });
  const precision = control.values.eventPrecision;
  const needsYear = precision !== "unknown";
  const needsMonth = precision === "month" || precision === "day";
  const needsDay = precision === "day";

  return (
    <form
      className="flex max-w-3xl flex-col gap-5 rounded-lg border border-border bg-surface p-4 shadow-soft sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void control.submit();
      }}
    >
      {control.errorMessage ? (
        <p
          role="alert"
          className="our-notice-reveal rounded-xl border border-danger/40 bg-danger-soft/40 px-3 py-2.5 text-meta font-medium text-danger"
        >
          {control.errorMessage}
        </p>
      ) : null}
      <TextField
        id="memory-create-title"
        label={MEMORIES_CONTENT.createTitleLabel}
        placeholder={MEMORIES_CONTENT.createTitlePlaceholder}
        maxLength={120}
        value={control.values.title}
        onChange={(event) => control.setField("title", event.target.value)}
      />
      <TextAreaField
        id="memory-create-description"
        label={MEMORIES_CONTENT.createDescriptionLabel}
        placeholder={MEMORIES_CONTENT.createDescriptionPlaceholder}
        rows={4}
        maxLength={2000}
        value={control.values.description}
        onChange={(event) => control.setField("description", event.target.value)}
      />
      <div className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:p-4">
        <label
          htmlFor="memory-create-event-precision"
          className="text-label font-medium text-foreground"
        >
          {MEMORIES_CONTENT.createEventDateLabel}
        </label>
        <select
          id="memory-create-event-precision"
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
            id="memory-create-event-year"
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
            id="memory-create-event-month"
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
            id="memory-create-event-day"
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
            htmlFor="memory-create-category"
            className="text-label font-medium text-foreground"
          >
            {MEMORIES_CONTENT.createCategoryLabel}
          </label>
          <select
            id="memory-create-category"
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
          <label htmlFor="memory-create-theme" className="text-label font-medium text-foreground">
            {MEMORIES_CONTENT.createThemeLabel}
          </label>
          <select
            id="memory-create-theme"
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
          <label htmlFor="memory-create-format" className="text-label font-medium text-foreground">
            {MEMORIES_CONTENT.createFormatLabel}
          </label>
          <select
            id="memory-create-format"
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
        <label htmlFor="memory-create-audience" className="text-label font-medium text-foreground">
          {MEMORIES_CONTENT.createAudienceLabel}
        </label>
        <select
          id="memory-create-audience"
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
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" disabled={control.submitting}>
          {control.submitting ? MEMORIES_CONTENT.createSubmitting : MEMORIES_CONTENT.createSubmit}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={control.submitting}
          onClick={control.reset}
        >
          {MEMORIES_CONTENT.lifecycleCancel}
        </Button>
        <ButtonLink href={`/families/${familyId}/memories`} variant="ghost">
          {MEMORIES_CONTENT.createBackToList}
        </ButtonLink>
      </div>
    </form>
  );
}
