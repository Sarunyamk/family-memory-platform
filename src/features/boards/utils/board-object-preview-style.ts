import type { CSSProperties } from "react";
import type { BoardObjectCropView, BoardObjectTransform } from "../types";

export type BoardCssVariableStyle = CSSProperties & {
  [key: `--${string}`]: string | number | undefined;
};

export function buildBoardObjectPlacementStyle(params: {
  transform: BoardObjectTransform;
  sheetWidth: number;
  sheetHeight: number;
  zIndex?: number;
}): CSSProperties {
  const { transform, sheetWidth, sheetHeight, zIndex } = params;
  const width = Math.max(1, sheetWidth);
  const height = Math.max(1, sheetHeight);
  return {
    position: "absolute",
    left: `${(transform.x / width) * 100}%`,
    top: `${(transform.y / height) * 100}%`,
    width: `${(transform.width / width) * 100}%`,
    height: `${(transform.height / height) * 100}%`,
    transform: `rotate(${transform.rotation}deg)`,
    ...(zIndex === undefined ? {} : { zIndex }),
  };
}

export function buildBoardObjectCropStyle(crop: BoardObjectCropView | null): CSSProperties {
  if (!crop) {
    return { position: "absolute", inset: 0 };
  }
  return {
    position: "absolute",
    left: `${-(crop.x / crop.width) * 100}%`,
    top: `${-(crop.y / crop.height) * 100}%`,
    width: `${100 / crop.width}%`,
    height: `${100 / crop.height}%`,
  };
}

export function buildBoardObjectFontSizeCqw(fontSize: number, sheetWidth: number): string {
  const scaled = sheetWidth > 0 ? (fontSize / sheetWidth) * 100 : 2;
  return `${Math.max(0.8, Math.min(40, scaled))}cqw`;
}

export function buildBoardTextObjectStyle(params: {
  transform: BoardObjectTransform;
  sheetWidth: number;
  sheetHeight: number;
  zIndex?: number;
  color: string;
  fontSize: number;
}): CSSProperties {
  return {
    ...buildBoardObjectPlacementStyle({
      transform: params.transform,
      sheetWidth: params.sheetWidth,
      sheetHeight: params.sheetHeight,
      ...(params.zIndex === undefined ? {} : { zIndex: params.zIndex }),
    }),
    color: params.color,
    fontSize: buildBoardObjectFontSizeCqw(params.fontSize, params.sheetWidth),
  };
}

export function buildBoardStickyObjectStyle(params: {
  transform: BoardObjectTransform;
  sheetWidth: number;
  sheetHeight: number;
  zIndex?: number;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
}): CSSProperties {
  return {
    ...buildBoardObjectPlacementStyle({
      transform: params.transform,
      sheetWidth: params.sheetWidth,
      sheetHeight: params.sheetHeight,
      ...(params.zIndex === undefined ? {} : { zIndex: params.zIndex }),
    }),
    backgroundColor: params.backgroundColor,
    color: params.textColor,
    fontSize: buildBoardObjectFontSizeCqw(params.fontSize, params.sheetWidth),
  };
}

export function buildBoardStageStyle(sheet: {
  width: number;
  height: number;
}): BoardCssVariableStyle {
  const width = Math.max(1, sheet.width);
  const height = Math.max(1, sheet.height);
  return {
    aspectRatio: `${width} / ${height}`,
    "--board-stage-aspect": width / height,
  };
}

export function buildBoardSheetStyle(index: number): BoardCssVariableStyle {
  const slot = ((index % 5) + 5) % 5;
  const tilt = (slot - 2) * 0.4;
  const shuffleDirection = index % 2 === 0 ? 1 : -1;
  return {
    "--board-tilt": `${tilt}deg`,
    "--board-stagger": `${Math.min(Math.max(index, 0), 8) * 40}ms`,
    "--board-shuffle-x": `${shuffleDirection * 18}px`,
    "--board-shuffle-rotate": `${shuffleDirection * 1.8}deg`,
  };
}
