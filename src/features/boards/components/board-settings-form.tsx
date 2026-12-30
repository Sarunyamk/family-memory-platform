"use client";

import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardSettingsForm } from "../hooks/use-board-settings-form";
import type { BoardDetailView, BoardView } from "../types";
import { BoardConflictNotice } from "./board-conflict-notice";
import { BoardThemeOptions } from "./board-theme-options";

export type BoardSettingsFormProps = {
  familyId: string;
  board: BoardDetailView;
  onUpdated: (view: BoardView, notice: string) => void;
  onReload: () => void;
};

/** Manager-only metadata/theme editor for an active board. */
export function BoardSettingsForm({
  familyId,
  board,
  onUpdated,
  onReload,
}: BoardSettingsFormProps) {
  const form = useBoardSettingsForm({ familyId, board, onUpdated });
  const nameId = `board-edit-name-${board.boardId}`;
  const descriptionId = `board-edit-description-${board.boardId}`;
  const themeName = `board-edit-theme-${board.boardId}`;
  const disabled = form.submitting;
  return (
    <section aria-labelledby={`${nameId}-heading`} className="our-board-detail-card">
      <div className="flex flex-col gap-1">
        <h3 id={`${nameId}-heading`} className="font-serif text-h3 font-semibold text-foreground">
          {BOARDS_CONTENT.editTitle}
        </h3>
        <p className="text-meta text-ink-2">{BOARDS_CONTENT.editDescription}</p>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {form.conflict ? <BoardConflictNotice onReload={onReload} /> : null}
        {form.errorMessage ? (
          <p
            role="alert"
            className="our-notice-reveal rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
          >
            {form.errorMessage}
          </p>
        ) : null}
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          <TextField
            id={nameId}
            label={BOARDS_CONTENT.nameLabel}
            placeholder={BOARDS_CONTENT.namePlaceholder}
            hint={BOARDS_CONTENT.nameHint}
            error={form.nameError ?? undefined}
            value={form.name}
            maxLength={BOARD_LIMITS.nameMaxLength}
            onChange={(event) => form.handleNameChange(event.target.value)}
            disabled={disabled}
            autoComplete="off"
            required
          />
          <TextAreaField
            id={descriptionId}
            label={BOARDS_CONTENT.descriptionLabel}
            placeholder={BOARDS_CONTENT.descriptionPlaceholder}
            hint={BOARDS_CONTENT.descriptionHint}
            error={form.descriptionError ?? undefined}
            value={form.description}
            maxLength={BOARD_LIMITS.descriptionMaxLength}
            onChange={(event) => form.handleDescriptionChange(event.target.value)}
            disabled={disabled}
          />
          <BoardThemeOptions
            name={themeName}
            legend={BOARDS_CONTENT.themeLegend}
            hint={BOARDS_CONTENT.themeHint}
            value={form.theme}
            disabled={disabled}
            onChange={form.handleThemeChange}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" disabled={disabled || !form.isDirty}>
              {form.submitting ? BOARDS_CONTENT.editSubmitting : BOARDS_CONTENT.editSubmit}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || !form.isDirty}
              onClick={form.reset}
            >
              {BOARDS_CONTENT.editReset}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
