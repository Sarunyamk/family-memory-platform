import type { ComponentPropsWithRef } from "react";
import { LOGIN_CONTENT } from "../constants/login-content";

export type RememberDeviceFieldProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "className"
> & {
  id: string;
  label?: string;
  hint?: string;
};

/** Opt-in remembered-device checkbox; unchecked by default on shared devices. */
export function RememberDeviceField({
  id,
  label = LOGIN_CONTENT.rememberDeviceLabel,
  hint = LOGIN_CONTENT.rememberDeviceHint,
  ...inputProps
}: RememberDeviceFieldProps) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-12 cursor-pointer items-center gap-3 text-body text-foreground"
    >
      <input
        {...inputProps}
        id={id}
        type="checkbox"
        className="size-5 shrink-0 rounded border-input-border accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="text-meta text-muted">{hint}</span>
      </span>
    </label>
  );
}
