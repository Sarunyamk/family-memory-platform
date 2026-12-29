import { BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";

export type BoardObjectTransform = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

export type BoardObjectTransformPatch = Partial<BoardObjectTransform>;

export type BoardSheetSize = {
  width: number;
  height: number;
};

export type AxisAlignedBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

const BOUNDS_EPSILON = 1e-6;

/**
 * Axis-aligned bounds of a rectangle rotated around its center in sheet
 * coordinates. Sheet-relative x/y are the unrotated top-left stored value.
 */
export function rotatedBoardObjectBounds(transform: BoardObjectTransform): AxisAlignedBounds {
  const radians = (transform.rotation * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const halfWidth = (Math.abs(transform.width * cos) + Math.abs(transform.height * sin)) / 2;
  const halfHeight = (Math.abs(transform.width * sin) + Math.abs(transform.height * cos)) / 2;
  const centerX = transform.x + transform.width / 2;
  const centerY = transform.y + transform.height / 2;
  return {
    minX: centerX - halfWidth,
    maxX: centerX + halfWidth,
    minY: centerY - halfHeight,
    maxY: centerY + halfHeight,
  };
}

/**
 * A board object must remain fully inside its sheet after rotation. Tolerance
 * absorbs floating-point trig noise without allowing real overflow.
 */
export function isBoardObjectTransformWithinSheet(
  transform: BoardObjectTransform,
  sheet: BoardSheetSize,
): boolean {
  const bounds = rotatedBoardObjectBounds(transform);
  return (
    bounds.minX >= -BOUNDS_EPSILON &&
    bounds.minY >= -BOUNDS_EPSILON &&
    bounds.maxX <= sheet.width + BOUNDS_EPSILON &&
    bounds.maxY <= sheet.height + BOUNDS_EPSILON
  );
}

export function mergeBoardObjectTransformPatch(
  base: BoardObjectTransform,
  patch: BoardObjectTransformPatch,
): BoardObjectTransform {
  return {
    x: patch.x ?? base.x,
    y: patch.y ?? base.y,
    width: patch.width ?? base.width,
    height: patch.height ?? base.height,
    rotation: patch.rotation ?? base.rotation,
  };
}

/** Checks width/height against the expected source aspect (within 1%). */
export function isBoardObjectAspectCompatible(
  width: number,
  height: number,
  expectedAspectRatio: number,
): boolean {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(expectedAspectRatio) ||
    expectedAspectRatio <= 0
  ) {
    return false;
  }
  const relativeError = Math.abs(width / height - expectedAspectRatio) / expectedAspectRatio;
  return relativeError <= BOARD_OBJECT_LIMITS.aspectRatioTolerance;
}

/**
 * Replaces an image while preserving the new source's aspect ratio. The new
 * rectangle is centered in and contained by the old rectangle (never grows or
 * leaves the sheet), preserving rotation.
 */
export function fitReplacementBoardObjectTransform(params: {
  oldTransform: BoardObjectTransform;
  aspectRatio: number;
}): BoardObjectTransform {
  const { oldTransform } = params;
  const aspectRatio =
    Number.isFinite(params.aspectRatio) && params.aspectRatio > 0 ? params.aspectRatio : 1;
  let width = oldTransform.width;
  let height = width / aspectRatio;
  if (height > oldTransform.height) {
    height = oldTransform.height;
    width = height * aspectRatio;
  }
  const centerX = oldTransform.x + oldTransform.width / 2;
  const centerY = oldTransform.y + oldTransform.height / 2;
  return {
    x: centerX - width / 2,
    y: centerY - height / 2,
    width,
    height,
    rotation: oldTransform.rotation,
  };
}
