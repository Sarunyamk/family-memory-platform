import { BOARD_THEME_OPTIONS } from "../constants/boards-content";
import type { BoardTheme } from "../types";
import { BoardThemeArt } from "./board-theme-art";

export type BoardThemeOptionsProps = {
  name: string;
  legend: string;
  hint?: string;
  value: BoardTheme;
  disabled?: boolean;
  onChange: (theme: BoardTheme) => void;
};

/** Accessible radio-card group with original theme artwork previews. */
export function BoardThemeOptions({
  name,
  legend,
  hint,
  value,
  disabled = false,
  onChange,
}: BoardThemeOptionsProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={hintId} disabled={disabled}>
      <legend className="text-label font-medium text-foreground">{legend}</legend>
      <div className="our-board-theme-options">
        {BOARD_THEME_OPTIONS.map((option) => (
          <label
            key={option.id}
            className="our-board-theme-option"
            data-checked={value === option.id ? "true" : "false"}
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              disabled={disabled}
              onChange={() => onChange(option.id)}
              className="our-board-theme-input"
            />
            <span
              className="our-board-theme-preview"
              data-board-theme={option.id}
              aria-hidden="true"
            >
              <BoardThemeArt theme={option.id} />
            </span>
            <span className="our-board-theme-copy">
              <span className="our-board-theme-label">{option.label}</span>
              <span className="our-board-theme-tagline">{option.tagline}</span>
              <span className="our-board-theme-desc">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
      {hint ? (
        <p id={hintId} className="text-meta text-muted">
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}
