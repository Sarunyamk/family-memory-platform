export const FILTER_CHIP_BASE_CLASSES =
  "inline-flex min-h-12 items-center justify-center rounded-pill border px-4 text-label font-medium transition-[transform,color,background-color,border-color,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60 motion-safe:active:scale-x-[1.03] motion-safe:active:scale-y-[0.95]";

export const FILTER_CHIP_STATE_CLASSES = {
  pressed: "border-primary bg-primary-soft font-semibold text-primary",
  unpressed: "border-input-border bg-surface text-foreground hover:bg-gold-pale/60",
} as const;
