import type { ComponentPropsWithRef } from "react";
import { TEXT_AREA_INPUT_CLASSES } from "@/lib/constants/ui/text-area-field";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type TextAreaFieldProps = Omit<ComponentPropsWithRef<"textarea">, "id" | "className"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  inputClassName?: string;
};

/** Label + textarea + hint/error primitive linked through aria-describedby. */
export function TextAreaField({
  id,
  label,
  hint,
  error,
  containerClassName,
  inputClassName,
  ...textareaProps
}: TextAreaFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={joinClassNames("flex flex-col gap-1.5", containerClassName)}>
      <label htmlFor={id} className="text-label font-medium text-foreground">
        {label}
      </label>
      <textarea
        {...textareaProps}
        id={id}
        className={joinClassNames(
          TEXT_AREA_INPUT_CLASSES,
          error ? "border-danger" : "border-input-border",
          inputClassName,
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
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
