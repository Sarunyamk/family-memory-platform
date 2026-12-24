export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "icon";

export const BUTTON_BASE_CLASSES =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-label font-semibold transition-[transform,color,background-color,border-color,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60 motion-safe:active:scale-x-[1.03] motion-safe:active:scale-y-[0.95]";

export const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active",
  secondary:
    "border border-input-border bg-surface text-primary hover:bg-primary-soft active:bg-primary-soft",
  ghost: "bg-transparent text-primary hover:bg-primary-soft active:bg-primary-soft",
  danger: "bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover",
};

export const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-12 px-5",
  icon: "size-12 p-0",
};
