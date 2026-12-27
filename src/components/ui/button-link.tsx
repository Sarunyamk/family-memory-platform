import type { MouseEvent, ReactNode } from "react";
import type { ButtonSize, ButtonVariant } from "@/lib/constants/ui/button";
import { getButtonClassName } from "@/lib/styles/button-classes";

export type { ButtonSize, ButtonVariant };

export type ButtonLinkProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
  href: string;
  disabled?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  title?: string;
  "aria-label"?: string;
  "aria-current"?: "page";
};

/** Anchor-styled button primitive; native buttons use `Button`. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  href,
  disabled = false,
  onClick,
  title,
  "aria-label": ariaLabel,
  "aria-current": ariaCurrent,
}: ButtonLinkProps) {
  return (
    <a
      href={href}
      className={getButtonClassName({ variant, size, className })}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
      aria-disabled={disabled || undefined}
    >
      {children}
    </a>
  );
}
