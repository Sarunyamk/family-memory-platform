"use client";

import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { usePassphraseVisibility } from "../hooks/use-passphrase-visibility";

export type PassphraseFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  name?: string;
  placeholder?: string;
  autoComplete?: string;
  defaultValue?: string;
};

export function PassphraseField({
  id,
  label,
  hint,
  error,
  name,
  placeholder,
  autoComplete = "current-password",
  defaultValue,
}: PassphraseFieldProps) {
  const { inputType, toggleText, toggleLabel, toggle } = usePassphraseVisibility();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={inputType}
          defaultValue={defaultValue}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={joinClassNames(
            TEXT_FIELD_INPUT_CLASSES,
            "pr-20",
            error ? "border-danger" : "border-input-border",
          )}
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={toggleLabel}
          className="absolute inset-y-1 right-1 inline-flex min-h-12 min-w-14 items-center justify-center rounded-md px-2 text-meta font-semibold text-primary hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {toggleText}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-meta font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-meta text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
