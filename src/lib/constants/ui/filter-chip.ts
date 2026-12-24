export const FILTER_CHIP_BASE_CLASSES =
  "inline-flex min-h-12 items-center justify-center rounded-pill border px-4 text-label font-medium transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const FILTER_CHIP_STATE_CLASSES = {
  pressed: "border-primary bg-primary-soft font-semibold text-primary",
  unpressed: "border-input-border bg-surface text-foreground hover:bg-gold-pale/60",
} as const;
