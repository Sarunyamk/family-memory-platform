export type BoardCanvasView = {
  x: number;
  y: number;
  zoom: number;
};

export type BoardCanvasSheetBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export const BOARD_CANVAS_MIN_ZOOM = 0.08;
export const BOARD_CANVAS_MAX_ZOOM = 2.4;
export const BOARD_CANVAS_FIT_PADDING = 32;
export const BOARD_CANVAS_MAX_FIT_ZOOM = 1;
export const BOARD_CANVAS_ZOOM_STEP = 1.25;

export function clampBoardCanvasZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.min(BOARD_CANVAS_MAX_ZOOM, Math.max(BOARD_CANVAS_MIN_ZOOM, zoom));
}

export function computeBoardCanvasFitView(params: {
  sheets: readonly BoardCanvasSheetBox[];
  viewportWidth: number;
  viewportHeight: number;
  padding?: number;
}): BoardCanvasView {
  const { sheets, viewportWidth, viewportHeight } = params;
  const padding = params.padding ?? BOARD_CANVAS_FIT_PADDING;
  const validSheets = sheets.filter((sheet) => sheet.width > 0 && sheet.height > 0);
  if (
    validSheets.length === 0 ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return {
      x: (Number.isFinite(viewportWidth) ? viewportWidth : 0) / 2,
      y: (Number.isFinite(viewportHeight) ? viewportHeight : 0) / 2,
      zoom: 0.5,
    };
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const sheet of validSheets) {
    minX = Math.min(minX, sheet.x);
    minY = Math.min(minY, sheet.y);
    maxX = Math.max(maxX, sheet.x + sheet.width);
    maxY = Math.max(maxY, sheet.y + sheet.height);
  }
  const boundsWidth = Math.max(1, maxX - minX);
  const boundsHeight = Math.max(1, maxY - minY);
  const availableWidth = Math.max(1, viewportWidth - padding * 2);
  const availableHeight = Math.max(1, viewportHeight - padding * 2);
  const zoom = clampBoardCanvasZoom(
    Math.min(
      BOARD_CANVAS_MAX_FIT_ZOOM,
      availableWidth / boundsWidth,
      availableHeight / boundsHeight,
    ),
  );
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  return {
    x: viewportWidth / 2 - centerX * zoom,
    y: viewportHeight / 2 - centerY * zoom,
    zoom,
  };
}

export function zoomBoardCanvasAtPoint(params: {
  view: BoardCanvasView;
  nextZoom: number;
  pointX: number;
  pointY: number;
}): BoardCanvasView {
  const { view, pointX, pointY } = params;
  const zoom = clampBoardCanvasZoom(params.nextZoom);
  const currentZoom = view.zoom > 0 ? view.zoom : 1;
  const ratio = zoom / currentZoom;
  return {
    zoom,
    x: pointX - (pointX - view.x) * ratio,
    y: pointY - (pointY - view.y) * ratio,
  };
}
