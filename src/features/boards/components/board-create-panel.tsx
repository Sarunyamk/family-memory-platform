"use client";

import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardCreateForm } from "../hooks/use-board-create-form";
import type { BoardView } from "../types";
import { BoardThemeOptions } from "./board-theme-options";

export type BoardCreatePanelProps = {
  familyId: string;
  onCreated: (board: BoardView) => void | Promise<void>;
  onClose: () => void;
};

/** Real create flow for a Family-wide Board with theme selection and validation. */
export function BoardCreatePanel({ familyId, onCreated, onClose }: BoardCreatePanelProps) {
  const form = useBoardCreateForm({ familyId, onCreated });
  return (
    <section aria-labelledby="board-create-title" className="our-board-panel">
      <div className="mb-4 flex flex-col gap-1">
        <h2 id="board-create-title" className="font-serif text-h2 font-semibold text-foreground">
          {BOARDS_CONTENT.createPanelTitle}
        </h2>
        <p className="max-w-2xl text-body text-ink-2">{BOARDS_CONTENT.createPanelDescription}</p>
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void form.submit();
        }}
      >
        <TextField
          id="board-create-name"
          label={BOARDS_CONTENT.nameLabel}
          placeholder={BOARDS_CONTENT.namePlaceholder}
          hint={BOARDS_CONTENT.nameHint}
          error={form.nameError ?? undefined}
          value={form.name}
          maxLength={BOARD_LIMITS.nameMaxLength}
          onChange={(event) => form.handleNameChange(event.target.value)}
          disabled={form.submitting}
          autoComplete="off"
          required
        />
        <TextAreaField
          id="board-create-description"
          label={BOARDS_CONTENT.descriptionLabel}
          placeholder={BOARDS_CONTENT.descriptionPlaceholder}
          hint={BOARDS_CONTENT.descriptionHint}
          error={form.descriptionError ?? undefined}
          value={form.description}
          maxLength={BOARD_LIMITS.descriptionMaxLength}
          onChange={(event) => form.handleDescriptionChange(event.target.value)}
          disabled={form.submitting}
        />
        <BoardThemeOptions
          name="board-create-theme"
          legend={BOARDS_CONTENT.themeLegend}
          hint={BOARDS_CONTENT.themeHint}
          value={form.theme}
          disabled={form.submitting}
          onChange={form.handleThemeChange}
        />
        {form.errorMessage ? (
          <p
            role="alert"
            className="our-notice-reveal rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
          >
            {form.errorMessage}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" disabled={form.submitting}>
            {form.submitting ? BOARDS_CONTENT.createSubmitting : BOARDS_CONTENT.createSubmit}
          </Button>
          <Button type="button" variant="secondary" disabled={form.submitting} onClick={onClose}>
            {BOARDS_CONTENT.createCancel}
          </Button>
        </div>
      </form>
    </section>
  );
}
