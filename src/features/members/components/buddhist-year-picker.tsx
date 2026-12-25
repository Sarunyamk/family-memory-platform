"use client";

import { useMemo, useRef, useState } from "react";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import { useOutsideClickDismiss } from "../hooks/use-outside-click-dismiss";
import {
  BUDDHIST_YEAR_MAX,
  BUDDHIST_YEAR_MIN,
  YEARS_PER_DECADE,
  applyManualBuddhistYear,
  decadeStartFor,
  defaultBuddhistBaseYear,
  handleYearPickerEnter,
  handleYearPickerEscape,
  isValidBuddhistYear,
  lastYearInDecade,
  yearsInDecade,
  type BuddhistYearPurpose,
} from "../utils/buddhist-year";
import { parseYearDigits } from "../utils/member-profile-form";

export type BuddhistYearPickerProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  purpose: BuddhistYearPurpose;
  clearable?: boolean;
  disabled?: boolean;
};

/**
 * Buddhist Era (พ.ศ.) year picker with a decade year-grid "calendar" and a
 * manual fallback for historical years. Only the year is ever stored; no day
 * or month is collected because Member profiles store birth/death year only.
 */
export function BuddhistYearPicker({
  id,
  label,
  hint,
  error,
  value,
  onChange,
  purpose,
  clearable = false,
  disabled = false,
}: BuddhistYearPickerProps) {
  const content = MEMBER_MANAGEMENT_CONTENT.yearPicker;
  const parsedYear = parseYearDigits(value);
  const selectedYear = isValidBuddhistYear(parsedYear) ? parsedYear : null;
  const [open, setOpen] = useState(false);
  const [decadeStart, setDecadeStart] = useState(() =>
    decadeStartFor(defaultBuddhistBaseYear(purpose)),
  );
  const [manualYear, setManualYear] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useOutsideClickDismiss(open, containerRef, () => setOpen(false));

  const years = useMemo(() => yearsInDecade(decadeStart), [decadeStart]);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const displayValue =
    selectedYear !== null ? `${content.rangePrefix} ${selectedYear}` : content.placeholder;
  const decadeEnd = lastYearInDecade(decadeStart);
  const isMinDecade = decadeStart <= BUDDHIST_YEAR_MIN;
  const isMaxDecade = decadeEnd >= BUDDHIST_YEAR_MAX;

  function openPanel(): void {
    const baseYear = selectedYear !== null ? selectedYear : defaultBuddhistBaseYear(purpose);
    setDecadeStart(decadeStartFor(baseYear));
    setManualYear(selectedYear !== null ? String(selectedYear) : "");
    setManualError(null);
    setOpen(true);
  }

  function closePanel(): void {
    setOpen(false);
    setManualError(null);
  }

  function applyYear(year: number): void {
    onChange(String(year));
    closePanel();
    triggerRef.current?.focus();
  }

  function applyManualYear(): void {
    applyManualBuddhistYear(manualYear, applyYear, () => setManualError(content.manualInvalid));
  }

  function dismissWithKeyboard(): void {
    closePanel();
    triggerRef.current?.focus();
  }

  function clearYear(): void {
    onChange("");
    closePanel();
    triggerRef.current?.focus();
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-medium text-foreground">
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={describedBy}
        data-invalid={error ? "true" : undefined}
        onClick={() => (open ? closePanel() : openPanel())}
        className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-md border bg-surface px-4 py-2 text-left text-body focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-primary-soft/40 disabled:opacity-70 ${
          error ? "border-danger" : "border-input-border"
        } ${selectedYear !== null ? "text-foreground" : "text-muted"}`}
      >
        <span>{displayValue}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0 text-primary"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-meta font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-meta text-muted">
          {hint}
        </p>
      ) : null}
      {open ? (
        <div
          role="dialog"
          aria-label={content.panelLabel}
          onKeyDown={(event) => handleYearPickerEscape(event.key, event, dismissWithKeyboard)}
          className="flex flex-col gap-3 rounded-xl border border-gold-soft bg-surface p-3 shadow-card"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={disabled || isMinDecade}
              aria-label={content.previousDecade}
              onClick={() =>
                setDecadeStart((current) => Math.max(BUDDHIST_YEAR_MIN, current - YEARS_PER_DECADE))
              }
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-md border border-input-border bg-surface text-label font-semibold text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <p className="text-center text-label font-semibold text-foreground">
              {`${content.rangePrefix} ${decadeStart} – ${decadeEnd}`}
            </p>
            <button
              type="button"
              aria-label={content.nextDecade}
              disabled={disabled || isMaxDecade}
              onClick={() =>
                setDecadeStart((current) => Math.min(BUDDHIST_YEAR_MAX, current + YEARS_PER_DECADE))
              }
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-md border border-input-border bg-surface text-label font-semibold text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
          <ul className="grid grid-cols-5 gap-2">
            {years.map((year) => {
              const selected = selectedYear === year;
              return (
                <li key={year}>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-pressed={selected}
                    aria-label={`${content.rangePrefix} ${year}${selected ? ` (${content.selectedSuffix})` : ""}`}
                    onClick={() => applyYear(year)}
                    className={`inline-flex min-h-12 w-full items-center justify-center rounded-md border px-1 text-label font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input-border bg-surface text-foreground hover:bg-primary-soft"
                    }`}
                  >
                    {year}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-col gap-1.5 border-t border-gold-soft/60 pt-3">
            <label htmlFor={`${id}-manual`} className="text-meta font-medium text-foreground">
              {content.manualLabel}
            </label>
            <div className="flex flex-wrap items-start gap-2">
              <input
                id={`${id}-manual`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                disabled={disabled}
                value={manualYear}
                placeholder={content.manualPlaceholder}
                aria-invalid={manualError ? true : undefined}
                aria-describedby={manualError ? `${id}-manual-error` : undefined}
                onChange={(event) => {
                  setManualYear(event.target.value);
                  setManualError(null);
                }}
                onKeyDown={(event) => handleYearPickerEnter(event.key, event, applyManualYear)}
                className={`min-h-12 min-w-0 flex-1 rounded-md border bg-surface px-3 text-body text-foreground focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  manualError ? "border-danger" : "border-input-border"
                }`}
              />
              <button
                type="button"
                disabled={disabled}
                onClick={applyManualYear}
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-input-border bg-surface px-4 text-label font-semibold text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {content.manualApply}
              </button>
            </div>
            {manualError ? (
              <p
                id={`${id}-manual-error`}
                role="alert"
                className="text-meta font-medium text-danger"
              >
                {manualError}
              </p>
            ) : null}
          </div>
          {clearable && selectedYear !== null ? (
            <button
              type="button"
              disabled={disabled}
              onClick={clearYear}
              className="inline-flex min-h-12 items-center justify-center rounded-md px-3 text-label font-semibold text-danger hover:bg-danger-soft/50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {content.clearLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
