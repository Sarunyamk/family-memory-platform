import type { CSSProperties } from "react";
import {
  DEFAULT_LIFE_BOOK_PICKER_COLOR,
  normalizeLifeBookColor,
  resolveLifeBookTextTone,
  type LifeBookTextTone,
} from "@/domain/members/life-book-color";

export type LifeBookColorPreview = {
  isCustom: boolean;
  hex: string | null;
  tone: LifeBookTextTone | null;
  pickerValue: string;
};

export type LifeBookColorDataAttributes = {
  "data-book-custom": "true" | "false";
  "data-book-ink"?: LifeBookTextTone;
};

const BOOK_COLOR_STYLE_PROPERTY = "--book-custom";

export function resolveLifeBookColorPreview(
  value: string | null | undefined,
): LifeBookColorPreview {
  const hex = normalizeLifeBookColor(value);
  const tone = hex ? resolveLifeBookTextTone(hex) : null;
  return {
    isCustom: hex !== null,
    hex,
    tone,
    pickerValue: hex ?? DEFAULT_LIFE_BOOK_PICKER_COLOR,
  };
}

/** Inline custom property consumed by shelf/overlay CSS; null when auto palette. */
export function buildLifeBookColorStyle(
  value: string | null | undefined,
): CSSProperties | undefined {
  const hex = normalizeLifeBookColor(value);
  if (!hex) return undefined;
  return { [BOOK_COLOR_STYLE_PROPERTY]: hex } as CSSProperties;
}

export function buildLifeBookColorDataAttributes(
  value: string | null | undefined,
): LifeBookColorDataAttributes {
  const tone = resolveLifeBookTextTone(value);
  if (!tone) return { "data-book-custom": "false" };
  return { "data-book-custom": "true", "data-book-ink": tone };
}
