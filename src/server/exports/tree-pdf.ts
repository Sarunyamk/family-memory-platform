import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { RelationshipSubtype } from "@/domain/constants/relationships";
import { TREE_PDF_CONTENT } from "@/features/tree/constants/tree-pdf-content";
import { formatThaiDigits } from "@/features/tree/utils/format-thai-digits";
import { formatTreeLifeYears } from "@/features/tree/utils/format-tree-life-years";
import { loadTreePdfFontBytes } from "./tree-pdf-font";
import type {
  TreePdfImageAsset,
  TreePdfMemberView,
  TreePdfModel,
  TreePdfRelationshipView,
} from "./tree-pdf-types";

export const TREE_PDF_PAGE_WIDTH = 841.89;
export const TREE_PDF_PAGE_HEIGHT = 595.28;

const PAGE_MARGIN = 28;
const HEADER_HEIGHT = 26;
const FOOTER_HEIGHT = 22;
const CONTENT_TOP = TREE_PDF_PAGE_HEIGHT - PAGE_MARGIN - HEADER_HEIGHT;
const CONTENT_BOTTOM = PAGE_MARGIN + FOOTER_HEIGHT;
const CONTENT_LEFT = PAGE_MARGIN;
const CONTENT_RIGHT = TREE_PDF_PAGE_WIDTH - PAGE_MARGIN;
const CONTENT_WIDTH = CONTENT_RIGHT - CONTENT_LEFT;
const CONTENT_HEIGHT = CONTENT_TOP - CONTENT_BOTTOM;
const OVERVIEW_GRAPH_TOP = CONTENT_TOP - 48;

const COLUMNS_PER_PAGE = 4;
const ROWS_PER_PAGE = 2;
const TILE_GUTTER = 22;
const MAX_PAGE_SCALE = 0.95;

const COLORS = {
  ink: rgb(0.11, 0.14, 0.16),
  muted: rgb(0.37, 0.42, 0.45),
  border: rgb(0.72, 0.77, 0.79),
  card: rgb(1, 1, 1),
  accent: rgb(0.76, 0.86, 0.9),
  parentEdge: rgb(0.18, 0.42, 0.46),
  partnerEdge: rgb(0.5, 0.32, 0.56),
  formerEdge: rgb(0.58, 0.58, 0.58),
  connector: rgb(0.72, 0.31, 0.16),
  overviewCard: rgb(0.94, 0.97, 0.98),
  overviewTile: rgb(0.83, 0.87, 0.9),
  photoBackdrop: rgb(0.96, 0.97, 0.98),
} as const;

type TileBounds = {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  width: number;
  height: number;
};

type MemberGridPosition = {
  row: number;
  column: number;
};

const graphemeSegmenter = new Intl.Segmenter("th", { granularity: "grapheme" });

function formatPdfDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(parsed);
}

function sanitizeLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function truncateText(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const clean = sanitizeLine(text);
  if (!clean) return "";
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;
  const ellipsis = "...";
  let result = "";
  for (const part of graphemeSegmenter.segment(clean)) {
    if (font.widthOfTextAtSize(`${result}${part.segment}${ellipsis}`, size) > maxWidth) break;
    result += part.segment;
  }
  return result ? `${result}${ellipsis}` : ellipsis;
}

function firstGrapheme(text: string): string {
  const clean = sanitizeLine(text);
  if (!clean) return "?";
  for (const part of graphemeSegmenter.segment(clean)) return part.segment;
  return "?";
}

function memberGridPosition(
  member: TreePdfMemberView,
  layout: TreePdfModel["layout"],
): MemberGridPosition {
  const columnStride = layout.cardWidth + layout.columnGap;
  const rowStride = layout.cardHeight + layout.rowGap;
  return {
    row: Math.max(0, Math.round((member.position.y - layout.padding) / rowStride)),
    column: Math.max(0, Math.round((member.position.x - layout.padding) / columnStride)),
  };
}

function tileBoundsFor(params: {
  layout: TreePdfModel["layout"];
  startColumn: number;
  endColumn: number;
  startRow: number;
  endRow: number;
}): TileBounds {
  const { layout } = params;
  const columnStride = layout.cardWidth + layout.columnGap;
  const rowStride = layout.cardHeight + layout.rowGap;
  const xMin = Math.max(0, layout.padding + params.startColumn * columnStride - TILE_GUTTER);
  const xMax = Math.min(
    layout.width,
    layout.padding + params.endColumn * columnStride + layout.cardWidth + TILE_GUTTER,
  );
  const yMin = Math.max(0, layout.padding + params.startRow * rowStride - TILE_GUTTER);
  const yMax = Math.min(
    layout.height,
    layout.padding + params.endRow * rowStride + layout.cardHeight + TILE_GUTTER,
  );
  return { xMin, xMax, yMin, yMax, width: xMax - xMin, height: yMax - yMin };
}

function drawHeader(page: PDFPage, font: PDFFont, title: string, rightLabel: string): void {
  const baseline = TREE_PDF_PAGE_HEIGHT - PAGE_MARGIN - 14;
  const rightWidth = font.widthOfTextAtSize(rightLabel, 9);
  const titleMaxWidth = CONTENT_WIDTH - rightWidth - 16;
  page.drawText(truncateText(title, font, 13, titleMaxWidth), {
    x: CONTENT_LEFT,
    y: baseline,
    size: 13,
    font,
    color: COLORS.ink,
  });
  page.drawText(rightLabel, {
    x: CONTENT_RIGHT - rightWidth,
    y: baseline + 1,
    size: 9,
    font,
    color: COLORS.muted,
  });
  page.drawLine({
    start: { x: CONTENT_LEFT, y: CONTENT_TOP + 4 },
    end: { x: CONTENT_RIGHT, y: CONTENT_TOP + 4 },
    thickness: 0.6,
    color: COLORS.border,
  });
}

function drawFooter(
  page: PDFPage,
  font: PDFFont,
  model: TreePdfModel,
  pageNumber: number,
  totalPages: number,
): void {
  const legend = [
    TREE_PDF_CONTENT.parentChildLegend,
    TREE_PDF_CONTENT.partnerLegend,
    TREE_PDF_CONTENT.formerPartnerLegend,
    TREE_PDF_CONTENT.crossPageLegend,
  ].join(" · ");
  const footerPrefix = `${TREE_PDF_CONTENT.footerViewPrefix}${formatPdfDateTime(model.generatedAt)}`;
  const leftText = truncateText(`${footerPrefix} · ${legend}`, font, 6.5, CONTENT_WIDTH * 0.76);
  page.drawText(leftText, {
    x: CONTENT_LEFT,
    y: 14,
    size: 6.5,
    font,
    color: COLORS.muted,
  });
  const pageLabel = `${TREE_PDF_CONTENT.pageLabelPrefix} ${formatThaiDigits(pageNumber)}${TREE_PDF_CONTENT.pageLabelSeparator}${formatThaiDigits(totalPages)}`;
  const pageLabelWidth = font.widthOfTextAtSize(pageLabel, 8);
  page.drawText(pageLabel, {
    x: CONTENT_RIGHT - pageLabelWidth,
    y: 13,
    size: 8,
    font,
    color: COLORS.ink,
  });
}

function relationDashArray(subtype: RelationshipSubtype): number[] | undefined {
  if (subtype === "former") return [1.2, 2.6];
  return [4, 3];
}

function drawRelationship(
  page: PDFPage,
  relationship: TreePdfRelationshipView,
  fromPoint: { x: number; y: number },
  toPoint: { x: number; y: number },
  thickness: number,
): void {
  if (relationship.kind === "parent_child") {
    const midY = (fromPoint.y + toPoint.y) / 2;
    page.drawLine({
      start: fromPoint,
      end: { x: fromPoint.x, y: midY },
      thickness,
      color: COLORS.parentEdge,
    });
    page.drawLine({
      start: { x: fromPoint.x, y: midY },
      end: { x: toPoint.x, y: midY },
      thickness,
      color: COLORS.parentEdge,
    });
    page.drawLine({
      start: { x: toPoint.x, y: midY },
      end: toPoint,
      thickness,
      color: COLORS.parentEdge,
    });
    return;
  }
  const color = relationship.subtype === "former" ? COLORS.formerEdge : COLORS.partnerEdge;
  page.drawLine({
    start: fromPoint,
    end: toPoint,
    thickness,
    color,
    dashArray: relationDashArray(relationship.subtype),
  });
}

export function clipSegmentToRect(params: {
  start: { x: number; y: number };
  end: { x: number; y: number };
  rect: { left: number; right: number; bottom: number; top: number };
}): { x: number; y: number } | null {
  const dx = params.end.x - params.start.x;
  const dy = params.end.y - params.start.y;
  let tMin = 0;
  let tMax = 1;
  const checks: Array<[number, number]> = [
    [-dx, params.start.x - params.rect.left],
    [dx, params.rect.right - params.start.x],
    [-dy, params.start.y - params.rect.bottom],
    [dy, params.rect.top - params.start.y],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) {
      if (r > tMax) return null;
      if (r > tMin) tMin = r;
    } else {
      if (r < tMin) return null;
      if (r < tMax) tMax = r;
    }
  }
  // Callers start inside the content rect and need the exit boundary toward end.
  return {
    x: params.start.x + tMax * dx,
    y: params.start.y + tMax * dy,
  };
}

type PageGeometry = {
  scale: number;
  offsetX: number;
  offsetY: number;
  tile: TileBounds;
  toX: (layoutX: number) => number;
  toTop: (layoutY: number) => number;
};

function buildPageGeometry(tile: TileBounds): PageGeometry {
  const safeWidth = Math.max(1, tile.width);
  const safeHeight = Math.max(1, tile.height);
  const scale = Math.min(CONTENT_WIDTH / safeWidth, CONTENT_HEIGHT / safeHeight, MAX_PAGE_SCALE);
  const renderedWidth = safeWidth * scale;
  const renderedHeight = safeHeight * scale;
  const offsetX = CONTENT_LEFT + (CONTENT_WIDTH - renderedWidth) / 2;
  const offsetY = CONTENT_TOP - (CONTENT_HEIGHT - renderedHeight) / 2;
  return {
    scale,
    offsetX,
    offsetY,
    tile,
    toX: (layoutX) => offsetX + (layoutX - tile.xMin) * scale,
    toTop: (layoutY) => offsetY - (layoutY - tile.yMin) * scale,
  };
}

type Rect = { x: number; y: number; width: number; height: number; bottom: number };

function memberRect(
  member: TreePdfMemberView,
  layout: TreePdfModel["layout"],
  geometry: PageGeometry,
): Rect {
  const x = geometry.toX(member.position.x);
  const top = geometry.toTop(member.position.y);
  const width = layout.cardWidth * geometry.scale;
  const height = layout.cardHeight * geometry.scale;
  return { x, y: top, width, height, bottom: top - height };
}

function cardAnchors(rect: Rect) {
  return {
    center: { x: rect.x + rect.width / 2, y: rect.y - rect.height / 2 },
    top: { x: rect.x + rect.width / 2, y: rect.y },
    bottom: { x: rect.x + rect.width / 2, y: rect.bottom },
    left: { x: rect.x, y: rect.y - rect.height / 2 },
    right: { x: rect.x + rect.width, y: rect.y - rect.height / 2 },
  };
}

function drawMemberImageFrame(params: {
  page: PDFPage;
  font: PDFFont;
  member: TreePdfMemberView;
  image: PDFImage | undefined;
  rect: Rect;
  pad: number;
  maxWidth: number;
  frameTop: number;
  frameHeight: number;
}): void {
  const { page, font, member, image, rect, pad, maxWidth, frameTop, frameHeight } = params;
  const frameBottom = frameTop - frameHeight;
  page.drawRectangle({
    x: rect.x + pad,
    y: frameBottom,
    width: maxWidth,
    height: frameHeight,
    color: COLORS.photoBackdrop,
    borderColor: COLORS.border,
    borderWidth: 0.6,
  });
  if (image) {
    const imagePad = 2;
    const availableWidth = maxWidth - imagePad * 2;
    const availableHeight = frameHeight - imagePad * 2;
    const ratio = Math.min(availableWidth / image.width, availableHeight / image.height);
    const width = image.width * ratio;
    const height = image.height * ratio;
    page.drawImage(image, {
      x: rect.x + pad + imagePad + (availableWidth - width) / 2,
      y: frameBottom + imagePad + (availableHeight - height) / 2,
      width,
      height,
    });
    return;
  }
  const radius = Math.min(frameHeight * 0.28, 18);
  const centerX = rect.x + pad + maxWidth / 2;
  const centerY = frameBottom + frameHeight / 2;
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: radius,
    color: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 0.6,
  });
  const initial = firstGrapheme(member.nickname);
  const initialSize = Math.min(16, radius * 1.05);
  const initialWidth = font.widthOfTextAtSize(initial, initialSize);
  page.drawText(initial, {
    x: centerX - initialWidth / 2,
    y: centerY - initialSize * 0.35,
    size: initialSize,
    font,
    color: COLORS.muted,
  });
}

function drawMemberCard(
  page: PDFPage,
  font: PDFFont,
  member: TreePdfMemberView,
  rect: Rect,
  image: PDFImage | undefined,
): void {
  page.drawRectangle({
    x: rect.x,
    y: rect.bottom,
    width: rect.width,
    height: rect.height,
    color: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 0.8,
  });
  page.drawRectangle({
    x: rect.x,
    y: rect.y - 5,
    width: rect.width,
    height: 5,
    color: COLORS.accent,
  });
  const pad = 7;
  const maxWidth = rect.width - pad * 2;
  const frameTop = rect.y - 10;
  const frameHeight = Math.min(72, rect.height * 0.38);
  drawMemberImageFrame({
    page,
    font,
    member,
    image,
    rect,
    pad,
    maxWidth,
    frameTop,
    frameHeight,
  });
  let cursor = frameTop - frameHeight - 11;
  const nickname = truncateText(member.nickname, font, 11.5, maxWidth);
  page.drawText(nickname, {
    x: rect.x + pad,
    y: cursor,
    size: 11.5,
    font,
    color: COLORS.ink,
  });
  cursor -= 13;
  if (member.alias && member.alias.trim()) {
    const alias = truncateText(
      `${TREE_PDF_CONTENT.aliasPrefix}${member.alias}`,
      font,
      8.5,
      maxWidth,
    );
    page.drawText(alias, {
      x: rect.x + pad,
      y: cursor,
      size: 8.5,
      font,
      color: COLORS.muted,
    });
    cursor -= 12;
  }
  const lifeYears = formatTreeLifeYears(member);
  page.drawText(truncateText(lifeYears.yearsLabel, font, 8.5, maxWidth), {
    x: rect.x + pad,
    y: cursor,
    size: 8.5,
    font,
    color: COLORS.ink,
  });
  cursor -= 12;
  page.drawText(
    truncateText(TREE_PDF_CONTENT.lifeStatusLabels[member.lifeStatus], font, 8, maxWidth),
    {
      x: rect.x + pad,
      y: cursor,
      size: 8,
      font,
      color: COLORS.muted,
    },
  );
  page.drawText(
    truncateText(
      `${TREE_PDF_CONTENT.generationPrefix}${formatThaiDigits(member.effectiveGeneration)}`,
      font,
      8,
      maxWidth,
    ),
    {
      x: rect.x + pad,
      y: rect.bottom + 8,
      size: 8,
      font,
      color: COLORS.muted,
    },
  );
}

function drawDetailPage(params: {
  page: PDFPage;
  font: PDFFont;
  model: TreePdfModel;
  geometry: PageGeometry;
  visibleMembers: readonly TreePdfMemberView[];
  allMembersById: ReadonlyMap<string, TreePdfMemberView>;
  gridByMemberId: ReadonlyMap<string, MemberGridPosition>;
  embeddedImagesByMemberId: ReadonlyMap<string, PDFImage>;
  startColumn: number;
  endColumn: number;
  startRow: number;
  endRow: number;
  pageNumber: number;
  pageNumberFor: (row: number, column: number) => number;
}): void {
  const {
    page,
    font,
    model,
    geometry,
    visibleMembers,
    allMembersById,
    gridByMemberId,
    embeddedImagesByMemberId,
    startColumn,
    endColumn,
    startRow,
    endRow,
    pageNumber,
    pageNumberFor,
  } = params;
  const visibleIds = new Set(visibleMembers.map((member) => member.memberId));
  const rectByMemberId = new Map<string, Rect>();
  for (const member of visibleMembers) {
    rectByMemberId.set(member.memberId, memberRect(member, model.layout, geometry));
  }
  const contentRect = {
    left: CONTENT_LEFT,
    right: CONTENT_RIGHT,
    bottom: CONTENT_BOTTOM,
    top: CONTENT_TOP,
  };
  const drawnConnectors = new Set<string>();

  for (const relationship of model.relationships) {
    const fromMember = allMembersById.get(relationship.fromMemberId);
    const toMember = allMembersById.get(relationship.toMemberId);
    if (!fromMember || !toMember) continue;
    const fromVisible = visibleIds.has(fromMember.memberId);
    const toVisible = visibleIds.has(toMember.memberId);
    if (!fromVisible && !toVisible) continue;

    if (fromVisible && toVisible) {
      const fromRect = rectByMemberId.get(fromMember.memberId);
      const toRect = rectByMemberId.get(toMember.memberId);
      if (!fromRect || !toRect) continue;
      if (relationship.kind === "parent_child") {
        const fromAnchors = cardAnchors(fromRect);
        const toAnchors = cardAnchors(toRect);
        drawRelationship(page, relationship, fromAnchors.bottom, toAnchors.top, 1.1);
      } else {
        const fromAnchors = cardAnchors(fromRect);
        const toAnchors = cardAnchors(toRect);
        const fromGrid = gridByMemberId.get(fromMember.memberId);
        const toGrid = gridByMemberId.get(toMember.memberId);
        const sameRow = fromGrid?.row === toGrid?.row;
        if (sameRow && fromRect.x <= toRect.x) {
          drawRelationship(page, relationship, fromAnchors.right, toAnchors.left, 1);
        } else if (sameRow) {
          drawRelationship(page, relationship, fromAnchors.left, toAnchors.right, 1);
        } else {
          drawRelationship(page, relationship, fromAnchors.center, toAnchors.center, 1);
        }
      }
      continue;
    }

    const visibleMember = fromVisible ? fromMember : toMember;
    const offPageMember = fromVisible ? toMember : fromMember;
    const visibleRect = rectByMemberId.get(visibleMember.memberId);
    if (!visibleRect) continue;
    const offPageGrid = gridByMemberId.get(offPageMember.memberId);
    if (!offPageGrid) continue;
    const targetPageNumber = pageNumberFor(offPageGrid.row, offPageGrid.column);
    if (targetPageNumber === pageNumber) continue;
    const start = cardAnchors(visibleRect).center;
    const end = {
      x: geometry.toX(offPageMember.position.x + model.layout.cardWidth / 2),
      y: geometry.toTop(offPageMember.position.y + model.layout.cardHeight / 2),
    };
    const boundary = clipSegmentToRect({
      start,
      end,
      rect: {
        left: contentRect.left + 1,
        right: contentRect.right - 1,
        bottom: contentRect.bottom + 1,
        top: contentRect.top - 1,
      },
    });
    if (!boundary) continue;
    const connectorKey = `${targetPageNumber}:${Math.round(boundary.x / 10)}:${Math.round(boundary.y / 10)}`;
    if (drawnConnectors.has(connectorKey)) continue;
    drawnConnectors.add(connectorKey);
    page.drawLine({
      start,
      end: boundary,
      thickness: 0.8,
      color: relationship.kind === "parent_child" ? COLORS.parentEdge : COLORS.partnerEdge,
      dashArray:
        relationship.kind === "parent_child" ? undefined : relationDashArray(relationship.subtype),
    });
    page.drawCircle({
      x: boundary.x,
      y: boundary.y,
      size: 3.2,
      color: COLORS.connector,
    });
    const label = `${TREE_PDF_CONTENT.crossPagePrefix} ${formatThaiDigits(targetPageNumber)}`;
    const labelWidth = font.widthOfTextAtSize(label, 7);
    const labelX =
      boundary.x > CONTENT_RIGHT - labelWidth - 16 ? boundary.x - labelWidth - 8 : boundary.x + 5;
    const labelY =
      boundary.y > CONTENT_TOP - 12 ? boundary.y - 10 : Math.min(boundary.y + 3, CONTENT_TOP - 10);
    page.drawText(label, {
      x: labelX,
      y: labelY,
      size: 7,
      font,
      color: COLORS.connector,
    });
  }

  for (const member of visibleMembers) {
    const rect = rectByMemberId.get(member.memberId);
    if (!rect) continue;
    drawMemberCard(page, font, member, rect, embeddedImagesByMemberId.get(member.memberId));
  }
  if (startColumn > endColumn || startRow > endRow || visibleMembers.length === 0) {
    // Keep empty tiles legible instead of rendering a blank page.
    const label = TREE_PDF_CONTENT.detailEmptyTitle;
    const width = font.widthOfTextAtSize(label, 13);
    page.drawText(label, {
      x: (TREE_PDF_PAGE_WIDTH - width) / 2,
      y: TREE_PDF_PAGE_HEIGHT / 2,
      size: 13,
      font,
      color: COLORS.muted,
    });
  }
}

function drawOverviewPage(params: {
  page: PDFPage;
  font: PDFFont;
  model: TreePdfModel;
  columns: number;
  rows: number;
  pagesX: number;
  pagesY: number;
  totalPages: number;
  pageNumberFor: (row: number, column: number) => number;
}): void {
  const { page, font, model, columns, rows, pagesX, pagesY, totalPages, pageNumberFor } = params;
  const summaryLines = [
    TREE_PDF_CONTENT.overviewDescription,
    `${TREE_PDF_CONTENT.membersLabel} ${formatThaiDigits(model.members.length)} · ${TREE_PDF_CONTENT.generationsLabel} ${formatThaiDigits(model.layout.rowCount)} · ${TREE_PDF_CONTENT.pagesLabel} ${formatThaiDigits(totalPages)} · ${TREE_PDF_CONTENT.generatedLabel} ${formatPdfDateTime(model.generatedAt)} · ${TREE_PDF_CONTENT.expiresLabel} ${formatPdfDateTime(model.expiresAt)}`,
    `${TREE_PDF_CONTENT.parentChildLegend} · ${TREE_PDF_CONTENT.partnerLegend} · ${TREE_PDF_CONTENT.formerPartnerLegend} · ${TREE_PDF_CONTENT.crossPageLegend}`,
  ];
  let summaryY = CONTENT_TOP - 8;
  for (const [index, line] of summaryLines.entries()) {
    const maxWidth = CONTENT_WIDTH;
    const size = index === 0 ? 9 : 7.5;
    page.drawText(truncateText(line, font, size, maxWidth), {
      x: CONTENT_LEFT,
      y: summaryY,
      size,
      font,
      color: index === 0 ? COLORS.ink : COLORS.muted,
    });
    summaryY -= index === 0 ? 13 : 11;
  }
  if (model.members.length === 0 || model.layout.width <= 0 || model.layout.height <= 0) {
    const label = TREE_PDF_CONTENT.detailEmptyTitle;
    const width = font.widthOfTextAtSize(label, 13);
    page.drawText(label, {
      x: (TREE_PDF_PAGE_WIDTH - width) / 2,
      y: TREE_PDF_PAGE_HEIGHT / 2 - 20,
      size: 13,
      font,
      color: COLORS.muted,
    });
    return;
  }
  const graphTop = OVERVIEW_GRAPH_TOP;
  const graphHeight = graphTop - CONTENT_BOTTOM;
  const graphScale = Math.min(
    CONTENT_WIDTH / model.layout.width,
    graphHeight / model.layout.height,
    0.5,
  );
  const graphWidth = model.layout.width * graphScale;
  const graphRenderedHeight = model.layout.height * graphScale;
  const offsetX = CONTENT_LEFT + (CONTENT_WIDTH - graphWidth) / 2;
  const offsetTop = graphTop - (graphHeight - graphRenderedHeight) / 2;
  const toX = (layoutX: number) => offsetX + layoutX * graphScale;
  const toTop = (layoutY: number) => offsetTop - layoutY * graphScale;
  const memberById = new Map(model.members.map((member) => [member.memberId, member]));

  for (const relationship of model.relationships) {
    const fromMember = memberById.get(relationship.fromMemberId);
    const toMember = memberById.get(relationship.toMemberId);
    if (!fromMember || !toMember) continue;
    const fromPoint = {
      x: toX(fromMember.position.x + model.layout.cardWidth / 2),
      y: toTop(fromMember.position.y + model.layout.cardHeight / 2),
    };
    const toPoint = {
      x: toX(toMember.position.x + model.layout.cardWidth / 2),
      y: toTop(toMember.position.y + model.layout.cardHeight / 2),
    };
    if (relationship.kind === "parent_child") {
      page.drawLine({
        start: fromPoint,
        end: toPoint,
        thickness: 0.6,
        color: COLORS.parentEdge,
      });
    } else {
      page.drawLine({
        start: fromPoint,
        end: toPoint,
        thickness: 0.5,
        color: relationship.subtype === "former" ? COLORS.formerEdge : COLORS.partnerEdge,
        dashArray: relationDashArray(relationship.subtype),
      });
    }
  }

  for (const member of model.members) {
    const x = toX(member.position.x);
    const top = toTop(member.position.y);
    const width = model.layout.cardWidth * graphScale;
    const height = model.layout.cardHeight * graphScale;
    page.drawRectangle({
      x,
      y: top - height,
      width,
      height,
      color: COLORS.overviewCard,
      borderColor: COLORS.border,
      borderWidth: 0.5,
    });
    const nameSize = Math.max(4.5, Math.min(7, width * 0.16));
    page.drawText(truncateText(member.nickname, font, nameSize, width - 4), {
      x: x + 2,
      y: top - nameSize - 2,
      size: nameSize,
      font,
      color: COLORS.ink,
    });
  }

  for (let pageY = 0; pageY < pagesY; pageY += 1) {
    for (let pageX = 0; pageX < pagesX; pageX += 1) {
      const startColumn = pageX * COLUMNS_PER_PAGE;
      const endColumn = Math.min(columns - 1, startColumn + COLUMNS_PER_PAGE - 1);
      const startRow = pageY * ROWS_PER_PAGE;
      const endRow = Math.min(rows - 1, startRow + ROWS_PER_PAGE - 1);
      const tile = tileBoundsFor({
        layout: model.layout,
        startColumn,
        endColumn,
        startRow,
        endRow,
      });
      const x = toX(tile.xMin);
      const top = toTop(tile.yMin);
      const width = tile.width * graphScale;
      const height = tile.height * graphScale;
      page.drawRectangle({
        x,
        y: top - height,
        width,
        height,
        borderColor: COLORS.overviewTile,
        borderWidth: 0.8,
        borderDashArray: [3, 2],
      });
      const label = `${TREE_PDF_CONTENT.pageLabelPrefix} ${formatThaiDigits(pageNumberFor(startRow, startColumn))}`;
      page.drawText(label, {
        x: x + 3,
        y: top - 9,
        size: 6.5,
        font,
        color: COLORS.ink,
      });
    }
  }
}

async function embedTreePdfMemberImages(params: {
  pdf: PDFDocument;
  model: TreePdfModel;
  imagesByMemberId: ReadonlyMap<string, TreePdfImageAsset> | undefined;
}): Promise<Map<string, PDFImage>> {
  const embeddedByStorageKey = new Map<string, PDFImage | null>();
  const embeddedByMemberId = new Map<string, PDFImage>();
  for (const member of params.model.members) {
    const image = member.displayImage;
    if (!image) continue;
    const asset = params.imagesByMemberId?.get(member.memberId);
    if (!asset || asset.mimeType !== image.mimeType) continue;
    let embedded = embeddedByStorageKey.get(image.storageKey);
    if (embedded === undefined) {
      try {
        const bytes =
          asset.bytes.byteOffset === 0 && asset.bytes.byteLength === asset.bytes.buffer.byteLength
            ? asset.bytes
            : asset.bytes.slice();
        embedded =
          asset.mimeType === "image/png"
            ? await params.pdf.embedPng(bytes)
            : await params.pdf.embedJpg(bytes);
      } catch {
        embedded = null;
      }
      embeddedByStorageKey.set(image.storageKey, embedded);
    }
    if (embedded) embeddedByMemberId.set(member.memberId, embedded);
  }
  return embeddedByMemberId;
}

/**
 * Generates a print-oriented PDF snapshot of a family tree layout using the
 * self-hosted Noto Sans Thai font (embedded subset). Large trees are tiled
 * into readable pages with an overview page map and cross-page connectors.
 */
export async function renderTreePdf(
  model: TreePdfModel,
  options: { imagesByMemberId?: ReadonlyMap<string, TreePdfImageAsset> } = {},
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(loadTreePdfFontBytes(), { subset: true });
  const generatedDate = new Date(model.generatedAt);
  if (!Number.isNaN(generatedDate.getTime())) {
    pdf.setCreationDate(generatedDate);
    pdf.setModificationDate(generatedDate);
  }
  const embeddedImagesByMemberId = await embedTreePdfMemberImages({
    pdf,
    model,
    imagesByMemberId: options.imagesByMemberId,
  });
  pdf.setTitle(`${TREE_PDF_CONTENT.documentTitlePrefix} ${model.familyName} · ${model.scopeLabel}`);
  pdf.setAuthor("Our Roots");
  pdf.setCreator("Our Roots");
  pdf.setProducer("Our Roots");

  const gridByMemberId = new Map<string, MemberGridPosition>();
  let maxColumn = 0;
  let maxRow = 0;
  for (const member of model.members) {
    const position = memberGridPosition(member, model.layout);
    gridByMemberId.set(member.memberId, position);
    maxColumn = Math.max(maxColumn, position.column);
    maxRow = Math.max(maxRow, position.row);
  }
  const columns =
    model.members.length === 0 ? 0 : Math.max(model.layout.columnCount, maxColumn + 1);
  const rows = model.members.length === 0 ? 0 : Math.max(model.layout.rowCount, maxRow + 1);
  const pagesX = Math.max(1, Math.ceil(columns / COLUMNS_PER_PAGE));
  const pagesY = Math.max(1, Math.ceil(rows / ROWS_PER_PAGE));
  const detailPageCount = pagesX * pagesY;
  const hasOverview = detailPageCount > 1;
  const totalPages = detailPageCount + (hasOverview ? 1 : 0);
  const pageOffset = hasOverview ? 2 : 1;
  const pageNumberFor = (row: number, column: number) =>
    Math.floor(row / ROWS_PER_PAGE) * pagesX + Math.floor(column / COLUMNS_PER_PAGE) + pageOffset;

  const allMembersById = new Map(model.members.map((member) => [member.memberId, member]));
  const headerTitle = `${model.familyName} · ${model.scopeLabel}`;

  if (model.members.length === 0) {
    const page = pdf.addPage([TREE_PDF_PAGE_WIDTH, TREE_PDF_PAGE_HEIGHT]);
    drawHeader(
      page,
      font,
      headerTitle,
      `${TREE_PDF_CONTENT.pageLabelPrefix} ${formatThaiDigits(1)}${TREE_PDF_CONTENT.pageLabelSeparator}${formatThaiDigits(1)}`,
    );
    const title = TREE_PDF_CONTENT.detailEmptyTitle;
    const description = TREE_PDF_CONTENT.detailEmptyDescription;
    const titleWidth = font.widthOfTextAtSize(title, 14);
    const descWidth = font.widthOfTextAtSize(description, 9.5);
    page.drawText(title, {
      x: (TREE_PDF_PAGE_WIDTH - titleWidth) / 2,
      y: TREE_PDF_PAGE_HEIGHT / 2 + 8,
      size: 14,
      font,
      color: COLORS.ink,
    });
    page.drawText(description, {
      x: (TREE_PDF_PAGE_WIDTH - descWidth) / 2,
      y: TREE_PDF_PAGE_HEIGHT / 2 - 12,
      size: 9.5,
      font,
      color: COLORS.muted,
    });
    drawFooter(page, font, model, 1, 1);
    return pdf.save();
  }

  if (hasOverview) {
    const page = pdf.addPage([TREE_PDF_PAGE_WIDTH, TREE_PDF_PAGE_HEIGHT]);
    drawHeader(
      page,
      font,
      `${TREE_PDF_CONTENT.overviewTitle} · ${model.familyName}`,
      `${TREE_PDF_CONTENT.pageLabelPrefix} 1 / ${formatThaiDigits(totalPages)}`,
    );
    drawOverviewPage({
      page,
      font,
      model,
      columns,
      rows,
      pagesX,
      pagesY,
      totalPages,
      pageNumberFor,
    });
    drawFooter(page, font, model, 1, totalPages);
  }

  for (let detailIndex = 0; detailIndex < detailPageCount; detailIndex += 1) {
    const pageX = detailIndex % pagesX;
    const pageY = Math.floor(detailIndex / pagesX);
    const startColumn = pageX * COLUMNS_PER_PAGE;
    const endColumn = Math.min(columns - 1, startColumn + COLUMNS_PER_PAGE - 1);
    const startRow = pageY * ROWS_PER_PAGE;
    const endRow = Math.min(rows - 1, startRow + ROWS_PER_PAGE - 1);
    const tile = tileBoundsFor({
      layout: model.layout,
      startColumn,
      endColumn,
      startRow,
      endRow,
    });
    const geometry = buildPageGeometry(tile);
    const pageNumber = detailIndex + pageOffset;
    const page = pdf.addPage([TREE_PDF_PAGE_WIDTH, TREE_PDF_PAGE_HEIGHT]);
    drawHeader(
      page,
      font,
      headerTitle,
      `${TREE_PDF_CONTENT.pageLabelPrefix} ${formatThaiDigits(pageNumber)} / ${formatThaiDigits(totalPages)}`,
    );
    const visibleMembers = model.members.filter((member) => {
      const position = gridByMemberId.get(member.memberId);
      if (!position) return false;
      return (
        position.row >= startRow &&
        position.row <= endRow &&
        position.column >= startColumn &&
        position.column <= endColumn
      );
    });
    drawDetailPage({
      page,
      font,
      model,
      geometry,
      visibleMembers,
      allMembersById,
      gridByMemberId,
      embeddedImagesByMemberId,
      startColumn,
      endColumn,
      startRow,
      endRow,
      pageNumber,
      pageNumberFor,
    });
    drawFooter(page, font, model, pageNumber, totalPages);
  }

  return pdf.save();
}
