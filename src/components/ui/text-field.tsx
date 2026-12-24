import type { InputHTMLAttributes } from "react";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  inputClassName?: string;
};

/**
 * Label + input + hint/error primitive. Callers own the id so helper and
 * error messages are linked through aria-describedby without client hooks.
 */
export function TextField({
  id,
  label,
  hint,
  error,
  containerClassName,
  inputClassName,
  ...inputProps
}: TextFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={joinClassNames("flex flex-col gap-1.5", containerClassName)}>
      <label htmlFor={id} className="text-label font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        className={joinClassNames(
          TEXT_FIELD_INPUT_CLASSES,
          error ? "border-danger" : "border-input-border",
          inputClassName,
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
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
