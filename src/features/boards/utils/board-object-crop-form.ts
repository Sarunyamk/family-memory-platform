import { BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";
import type { BoardObjectCropView } from "@/domain/schemas/board-object";

export type BoardCropField = "x" | "y" | "width" | "height";
export type BoardCropPercentValues = Record<BoardCropField, string>;
export type BoardCropErrorCode = "invalid" | "min_size" | "out_of_bounds";

export type BoardCropValidationResult =
  | { ok: true; crop: BoardObjectCropView | null }
  | { ok: false; errors: Partial<Record<BoardCropField, BoardCropErrorCode>> };

const FULL_CROP: BoardCropPercentValues = { x: "0", y: "0", width: "100", height: "100" };
const EPSILON = 0.0001;

function formatPercent(value: number): string {
  return String(Number((value * 100).toFixed(2)));
}

function parsePercent(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return null;
  return parsed;
}

export function boardCropToPercentValues(crop: BoardObjectCropView | null): BoardCropPercentValues {
  if (!crop) return { ...FULL_CROP };
  return {
    x: formatPercent(crop.x),
    y: formatPercent(crop.y),
    width: formatPercent(crop.width),
    height: formatPercent(crop.height),
  };
}

/** Validates percentage inputs (0–100) and converts them to normalized crop or null (no crop). */
export function validateBoardCropPercentValues(
  values: BoardCropPercentValues,
): BoardCropValidationResult {
  const errors: Partial<Record<BoardCropField, BoardCropErrorCode>> = {};
  const parsed: Partial<Record<BoardCropField, number>> = {};
  for (const field of ["x", "y", "width", "height"] as const) {
    const value = parsePercent(values[field]);
    if (value === null) errors[field] = "invalid";
    else parsed[field] = value;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const minPercent = BOARD_OBJECT_LIMITS.cropMinSize * 100;
  if ((parsed.width ?? 0) < minPercent - EPSILON || (parsed.height ?? 0) < minPercent - EPSILON) {
    if ((parsed.width ?? 0) < minPercent - EPSILON) errors.width = "min_size";
    if ((parsed.height ?? 0) < minPercent - EPSILON) errors.height = "min_size";
  }
  if ((parsed.x ?? 0) + (parsed.width ?? 0) > 100 + EPSILON) {
    errors.width = errors.width ?? "out_of_bounds";
  }
  if ((parsed.y ?? 0) + (parsed.height ?? 0) > 100 + EPSILON) {
    errors.height = errors.height ?? "out_of_bounds";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const x = (parsed.x ?? 0) / 100;
  const y = (parsed.y ?? 0) / 100;
  const width = (parsed.width ?? 0) / 100;
  const height = (parsed.height ?? 0) / 100;
  const isFull =
    Math.abs(x) < EPSILON &&
    Math.abs(y) < EPSILON &&
    Math.abs(width - 1) < EPSILON &&
    Math.abs(height - 1) < EPSILON;
  return { ok: true, crop: isFull ? null : { x, y, width, height } };
}

export function cropsEqual(a: BoardObjectCropView | null, b: BoardObjectCropView | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    Math.abs(a.x - b.x) < EPSILON &&
    Math.abs(a.y - b.y) < EPSILON &&
    Math.abs(a.width - b.width) < EPSILON &&
    Math.abs(a.height - b.height) < EPSILON
  );
}

export function isBoardCropFormDirty(
  originalCrop: BoardObjectCropView | null,
  values: BoardCropPercentValues,
): boolean {
  const validation = validateBoardCropPercentValues(values);
  if (!validation.ok) return true;
  return !cropsEqual(originalCrop, validation.crop);
}
