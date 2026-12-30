import type { ReactNode, Ref } from "react";
import type { ButtonSize, ButtonVariant } from "@/lib/constants/ui/button";
import { getButtonClassName } from "@/lib/styles/button-classes";

export type { ButtonSize, ButtonVariant };

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: () => void;
  title?: string;
  ref?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
  "aria-expanded"?: boolean;
};

/** Native button primitive; anchor actions use `ButtonLink`. */
export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  type = "button",
  disabled = false,
  onClick,
  title,
  ref,
  "aria-label": ariaLabel,
  "aria-expanded": ariaExpanded,
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={getButtonClassName({ variant, size, className })}
      disabled={disabled}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
    >
      {children}
    </button>
  );
}
