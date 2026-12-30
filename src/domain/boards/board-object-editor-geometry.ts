import { BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";
import {
  isBoardObjectTransformWithinSheet,
  rotatedBoardObjectBounds,
} from "./board-object-geometry";

export type BoardEditorTransform = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

export type BoardEditorSheet = {
  width: number;
  height: number;
};

export type BoardEditorPoint = {
  x: number;
  y: number;
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rotateVector(x: number, y: number, degrees: number): BoardEditorPoint {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

export function normalizeBoardObjectRotation(rotation: number): number {
  if (!Number.isFinite(rotation)) return 0;
  const wrapped = ((((rotation + 180) % 360) + 360) % 360) - 180;
  const rounded = round2(wrapped);
  return Math.abs(rounded) < 0.005 ? 0 : rounded;
}

/** Moves a rotated object while clamping its rotated AABB inside the sheet. */
export function moveBoardObjectBy(params: {
  transform: BoardEditorTransform;
  sheet: BoardEditorSheet;
  deltaX: number;
  deltaY: number;
}): BoardEditorTransform {
  const { transform, sheet, deltaX, deltaY } = params;
  const bounds = rotatedBoardObjectBounds(transform);
  const halfWidth = (bounds.maxX - bounds.minX) / 2;
  const halfHeight = (bounds.maxY - bounds.minY) / 2;
  const centerX = transform.x + transform.width / 2 + deltaX;
  const centerY = transform.y + transform.height / 2 + deltaY;
  const clampedCenterX =
    halfWidth * 2 >= sheet.width
      ? sheet.width / 2
      : clamp(centerX, halfWidth, sheet.width - halfWidth);
  const clampedCenterY =
    halfHeight * 2 >= sheet.height
      ? sheet.height / 2
      : clamp(centerY, halfHeight, sheet.height - halfHeight);
  return {
    ...transform,
    x: round2(clampedCenterX - transform.width / 2),
    y: round2(clampedCenterY - transform.height / 2),
  };
}

/** Scales an object around its center; returns null when the sheet cannot fit it. */
export function scaleBoardObjectAroundCenter(params: {
  transform: BoardEditorTransform;
  sheet: BoardEditorSheet;
  factor: number;
}): BoardEditorTransform | null {
  const { transform, sheet, factor } = params;
  if (!Number.isFinite(factor) || factor <= 0) return null;
  const nextWidth = clamp(
    round2(transform.width * factor),
    BOARD_OBJECT_LIMITS.minSize,
    BOARD_OBJECT_LIMITS.maxSize,
  );
  const nextHeight = clamp(
    round2(transform.height * factor),
    BOARD_OBJECT_LIMITS.minSize,
    BOARD_OBJECT_LIMITS.maxSize,
  );
  const centerX = transform.x + transform.width / 2;
  const centerY = transform.y + transform.height / 2;
  const candidate: BoardEditorTransform = {
    ...transform,
    width: nextWidth,
    height: nextHeight,
    x: round2(centerX - nextWidth / 2),
    y: round2(centerY - nextHeight / 2),
  };
  return isBoardObjectTransformWithinSheet(candidate, sheet) ? candidate : null;
}

/** Rotates around center by a delta (accessible button step). */
export function rotateBoardObjectBy(params: {
  transform: BoardEditorTransform;
  sheet: BoardEditorSheet;
  deltaDegrees: number;
}): BoardEditorTransform | null {
  const { transform, sheet, deltaDegrees } = params;
  const candidate: BoardEditorTransform = {
    ...transform,
    rotation: normalizeBoardObjectRotation(transform.rotation + deltaDegrees),
  };
  return isBoardObjectTransformWithinSheet(candidate, sheet) ? candidate : null;
}

/** Rotates following the pointer around the object center; rejects out-of-bounds angles. */
export function rotateBoardObjectFromPointer(params: {
  transform: BoardEditorTransform;
  sheet: BoardEditorSheet;
  pointerStart: BoardEditorPoint;
  pointerCurrent: BoardEditorPoint;
}): BoardEditorTransform | null {
  const { transform, sheet, pointerStart, pointerCurrent } = params;
  const centerX = transform.x + transform.width / 2;
  const centerY = transform.y + transform.height / 2;
  const startAngle =
    (Math.atan2(pointerStart.y - centerY, pointerStart.x - centerX) * 180) / Math.PI;
  const currentAngle =
    (Math.atan2(pointerCurrent.y - centerY, pointerCurrent.x - centerX) * 180) / Math.PI;
  const candidate: BoardEditorTransform = {
    ...transform,
    rotation: normalizeBoardObjectRotation(transform.rotation + (currentAngle - startAngle)),
  };
  return isBoardObjectTransformWithinSheet(candidate, sheet) ? candidate : null;
}

/**
 * Resizes from the bottom-right handle while pinning the rotated top-left
 * corner. Image/sticker callers pass preserveAspect=true to keep source ratio.
 */
export function resizeBoardObjectFromPointer(params: {
  transform: BoardEditorTransform;
  sheet: BoardEditorSheet;
  pointerStart: BoardEditorPoint;
  pointerCurrent: BoardEditorPoint;
  preserveAspect: boolean;
}): BoardEditorTransform | null {
  const { transform, sheet, pointerStart, pointerCurrent, preserveAspect } = params;
  const deltaX = pointerCurrent.x - pointerStart.x;
  const deltaY = pointerCurrent.y - pointerStart.y;
  const radians = (transform.rotation * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const localDeltaX = deltaX * cos + deltaY * sin;
  const localDeltaY = -deltaX * sin + deltaY * cos;
  let nextWidth: number;
  let nextHeight: number;
  if (preserveAspect) {
    const denominator = transform.width * transform.width + transform.height * transform.height;
    const projection =
      (localDeltaX * transform.width + localDeltaY * transform.height) / denominator;
    const minScale = Math.max(
      BOARD_OBJECT_LIMITS.minSize / transform.width,
      BOARD_OBJECT_LIMITS.minSize / transform.height,
    );
    const maxScale = Math.min(
      BOARD_OBJECT_LIMITS.maxSize / transform.width,
      BOARD_OBJECT_LIMITS.maxSize / transform.height,
    );
    const scale = clamp(1 + projection, minScale, Math.max(minScale, maxScale));
    nextWidth = round2(transform.width * scale);
    nextHeight = round2(transform.height * scale);
  } else {
    nextWidth = round2(
      clamp(
        transform.width + localDeltaX,
        BOARD_OBJECT_LIMITS.minSize,
        BOARD_OBJECT_LIMITS.maxSize,
      ),
    );
    nextHeight = round2(
      clamp(
        transform.height + localDeltaY,
        BOARD_OBJECT_LIMITS.minSize,
        BOARD_OBJECT_LIMITS.maxSize,
      ),
    );
  }
  const centerX = transform.x + transform.width / 2;
  const centerY = transform.y + transform.height / 2;
  const topLeftOffset = rotateVector(
    -transform.width / 2,
    -transform.height / 2,
    transform.rotation,
  );
  const newCenterOffset = rotateVector(nextWidth / 2, nextHeight / 2, transform.rotation);
  const nextCenterX = centerX + topLeftOffset.x + newCenterOffset.x;
  const nextCenterY = centerY + topLeftOffset.y + newCenterOffset.y;
  const candidate: BoardEditorTransform = {
    ...transform,
    width: nextWidth,
    height: nextHeight,
    x: round2(nextCenterX - nextWidth / 2),
    y: round2(nextCenterY - nextHeight / 2),
  };
  return isBoardObjectTransformWithinSheet(candidate, sheet) ? candidate : null;
}
