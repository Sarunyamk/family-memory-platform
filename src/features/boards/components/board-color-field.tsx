"use client";

export type BoardColorOption = { value: string; label: string };

export type BoardColorFieldProps = {
  id: string;
  label: string;
  value: string;
  palette: readonly BoardColorOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
};

/** Accessible palette swatches + native color picker for board payload colors. */
export function BoardColorField({
  id,
  label,
  value,
  palette,
  disabled = false,
  onChange,
}: BoardColorFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-label font-medium text-foreground">
        {label}
      </span>
      <div className="our-board-color-swatches" role="group" aria-labelledby={`${id}-label`}>
        {palette.map((option) => (
          <button
            key={option.value}
            type="button"
            className="our-board-color-swatch"
            style={{ backgroundColor: option.value }}
            data-selected={value.toLowerCase() === option.value.toLowerCase() ? "true" : "false"}
            aria-label={`${label}: ${option.label}`}
            aria-pressed={value.toLowerCase() === option.value.toLowerCase()}
            disabled={disabled}
            onClick={() => onChange(option.value)}
          >
            <span className="sr-only">{option.label}</span>
          </button>
        ))}
        <label className="our-board-color-picker-label">
          <span className="sr-only">{`${label}: เลือกสีกำหนดเอง`}</span>
          <input
            id={id}
            type="color"
            className="our-board-color-picker"
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
