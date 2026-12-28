export type LifeBookTextTone = "dark" | "light";

export type LifeBookRgb = {
  r: number;
  g: number;
  b: number;
};

const LIFE_BOOK_COLOR_INPUT_PATTERN = /^#?[0-9a-f]{6}$/i;

/** Fallback shown by the native picker when a Member uses the auto palette. */
export const DEFAULT_LIFE_BOOK_PICKER_COLOR = "#2f5243";

// --or-ink and --or-paper from the Modern Heritage 2.0 palette.
const DARK_TEXT_RGB: LifeBookRgb = { r: 0x22, g: 0x3a, b: 0x30 };
const LIGHT_TEXT_RGB: LifeBookRgb = { r: 0xf7, g: 0xf3, b: 0xe9 };

export function isValidLifeBookColorInput(value: string): boolean {
  return LIFE_BOOK_COLOR_INPUT_PATTERN.test(value.trim());
}

/**
 * Normalizes a user-entered hex color (#RRGGBB or RRGGBB, any case) into the
 * canonical lowercase #rrggbb stored on Member. Invalid input returns null.
 */
export function normalizeLifeBookColor(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!LIFE_BOOK_COLOR_INPUT_PATTERN.test(trimmed)) return null;
  return `#${trimmed.replace(/^#/, "").toLowerCase()}`;
}

export function parseLifeBookColor(value: string | null | undefined): LifeBookRgb | null {
  const normalized = normalizeLifeBookColor(value);
  if (!normalized) return null;
  const hex = normalized.slice(1);
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function srgbChannelToLinear(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminanceForRgb(rgb: LifeBookRgb): number {
  return (
    0.2126 * srgbChannelToLinear(rgb.r) +
    0.7152 * srgbChannelToLinear(rgb.g) +
    0.0722 * srgbChannelToLinear(rgb.b)
  );
}

export function relativeLuminanceForLifeBookColor(value: string | null | undefined): number | null {
  const rgb = parseLifeBookColor(value);
  return rgb ? relativeLuminanceForRgb(rgb) : null;
}

function contrastRatio(first: LifeBookRgb, second: LifeBookRgb): number {
  const firstLuminance = relativeLuminanceForRgb(first);
  const secondLuminance = relativeLuminanceForRgb(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks a readable text tone from the chosen cover color using WCAG relative
 * luminance: light backgrounds get dark ink, dark backgrounds get light paper.
 * It compares the actual ink/paper contrast ratios and picks the stronger one.
 */
export function resolveLifeBookTextTone(value: string | null | undefined): LifeBookTextTone | null {
  const background = parseLifeBookColor(value);
  if (!background) return null;
  const darkContrast = contrastRatio(background, DARK_TEXT_RGB);
  const lightContrast = contrastRatio(background, LIGHT_TEXT_RGB);
  return darkContrast >= lightContrast ? "dark" : "light";
}
