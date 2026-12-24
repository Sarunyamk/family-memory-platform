export type BadgeTone = "neutral" | "primary" | "accent" | "success" | "warning" | "danger";

export const BADGE_BASE_CLASSES =
  "inline-flex min-h-7 items-center rounded-pill px-3 py-1 text-meta font-medium";

export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-gold-pale text-foreground",
  primary: "bg-primary-soft text-primary",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};
