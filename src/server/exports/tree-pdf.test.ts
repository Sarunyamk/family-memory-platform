import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { TreeLayoutMetrics } from "@/domain/tree/tree-layout";
import { renderTreePdf, TREE_PDF_PAGE_HEIGHT, TREE_PDF_PAGE_WIDTH } from "./tree-pdf";
import type { TreePdfMemberView, TreePdfModel, TreePdfRelationshipView } from "./tree-pdf-types";

const GENERATED_AT = "2027-01-02T00:00:00.000Z";
const EXPIRES_AT = "2027-01-09T00:00:00.000Z";
const CARD_WIDTH = 156;
const CARD_HEIGHT = 204;
const COLUMN_GAP = 56;
const ROW_GAP = 104;
const PADDING = 48;
const COLUMN_STRIDE = CARD_WIDTH + COLUMN_GAP;
const ROW_STRIDE = CARD_HEIGHT + ROW_GAP;

function layoutMetrics(columns: number, rows: number): TreeLayoutMetrics {
  return {
    width: PADDING * 2 + columns * CARD_WIDTH + Math.max(0, columns - 1) * COLUMN_GAP,
    height: PADDING * 2 + rows * CARD_HEIGHT + Math.max(0, rows - 1) * ROW_GAP,
    cardWidth: CARD_WIDTH,
    cardHeight: CARD_HEIGHT,
    columnGap: COLUMN_GAP,
    rowGap: ROW_GAP,
    padding: PADDING,
    rowCount: rows,
    columnCount: columns,
  };
}

function memberAt(
  index: number,
  row: number,
  column: number,
  overrides: Partial<TreePdfMemberView> = {},
): TreePdfMemberView {
  return {
    memberId: `member-${index}`,
    nickname: `สมาชิก ${index}`,
    alias: null,
    birthYear: 2500 + row,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    effectiveGeneration: row + 1,
    position: {
      x: PADDING + column * COLUMN_STRIDE,
      y: PADDING + row * ROW_STRIDE,
    },
    ...overrides,
  };
}

function baseModel(overrides: Partial<TreePdfModel> = {}): TreePdfModel {
  const members = [
    memberAt(1, 0, 0, { nickname: "สมปอง", alias: "ปอง", birthYear: 2498 }),
    memberAt(2, 0, 1, {
      nickname: "มาลี กาญจน์",
      birthYear: 2500,
      birthYearUnknown: false,
    }),
    memberAt(3, 1, 0, { nickname: "อรุณ", birthYearUnknown: true, birthYear: null }),
    memberAt(4, 1, 1, {
      nickname: "เพ็ญ",
      lifeStatus: "deceased",
      deathYear: 2560,
    }),
  ];
  const relationships: TreePdfRelationshipView[] = [
    {
      relationshipId: "rel-1",
      kind: "partner",
      fromMemberId: "member-1",
      toMemberId: "member-2",
      subtype: "married",
      roleLabel: null,
    },
    {
      relationshipId: "rel-2",
      kind: "parent_child",
      fromMemberId: "member-1",
      toMemberId: "member-3",
      subtype: "biological",
      roleLabel: null,
    },
    {
      relationshipId: "rel-3",
      kind: "parent_child",
      fromMemberId: "member-2",
      toMemberId: "member-4",
      subtype: "unknown",
      roleLabel: null,
    },
  ];
  return {
    familyName: "ครอบครัวทดสอบ",
    scopeLabel: "ทั้งผัง",
    generatedAt: GENERATED_AT,
    expiresAt: EXPIRES_AT,
    members,
    relationships,
    layout: layoutMetrics(2, 2),
    ...overrides,
  };
}

describe("renderTreePdf", () => {
  it("renders a small tree as a single valid A4-landscape Thai PDF", async () => {
    const bytes = await renderTreePdf(baseModel());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(2_000);
    expect(bytes.byteLength).toBeLessThan(50 * 1024 * 1024);
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBe(1);
    const page = loaded.getPage(0);
    expect(page.getSize().width).toBeCloseTo(TREE_PDF_PAGE_WIDTH, 1);
    expect(page.getSize().height).toBeCloseTo(TREE_PDF_PAGE_HEIGHT, 1);
    expect(loaded.getTitle()).toContain("ครอบครัวทดสอบ");
    expect(loaded.getTitle()).toContain("ทั้งผัง");
    expect(loaded.getAuthor()).toBe("Our Roots");
  });

  it("splits large trees into tiled pages with an overview page and cross-page connectors", async () => {
    const columns = 6;
    const rows = 3;
    const members: TreePdfMemberView[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const index = row * columns + column + 1;
        members.push(
          memberAt(index, row, column, {
            nickname: `สมาชิกทดสอบขนาดยาว ${index}`,
            lifeStatus: index === 18 ? "unknown" : index === 17 ? "deceased" : "living",
            deathYear: index === 17 ? 2561 : null,
          }),
        );
      }
    }
    const relationships: TreePdfRelationshipView[] = [];
    for (let row = 1; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const child = row * columns + column + 1;
        const parent = (row - 1) * columns + column + 1;
        relationships.push({
          relationshipId: `parent-${parent}-${child}`,
          kind: "parent_child",
          fromMemberId: `member-${parent}`,
          toMemberId: `member-${child}`,
          subtype: column % 2 === 0 ? "biological" : "unknown",
          roleLabel: null,
        });
      }
    }
    relationships.push(
      {
        relationshipId: "partner-cross-page",
        kind: "partner",
        fromMemberId: "member-4",
        toMemberId: "member-5",
        subtype: "married",
        roleLabel: null,
      },
      {
        relationshipId: "former-cross-page",
        kind: "partner",
        fromMemberId: "member-1",
        toMemberId: "member-18",
        subtype: "former",
        roleLabel: null,
      },
    );
    const bytes = await renderTreePdf(
      baseModel({
        scopeLabel: "ช่วงรุ่น",
        members,
        relationships,
        layout: layoutMetrics(columns, rows),
      }),
    );
    const loaded = await PDFDocument.load(bytes);
    // 6 columns / 4 per page = 2 page-columns; 3 rows / 2 per page = 2 page-rows
    // => 4 detail pages + 1 overview page.
    expect(loaded.getPageCount()).toBe(5);
    for (let index = 0; index < loaded.getPageCount(); index += 1) {
      const page = loaded.getPage(index);
      expect(page.getSize().width).toBeCloseTo(TREE_PDF_PAGE_WIDTH, 1);
      expect(page.getSize().height).toBeCloseTo(TREE_PDF_PAGE_HEIGHT, 1);
    }
  });

  it("renders an empty state page when no members are in scope", async () => {
    const bytes = await renderTreePdf(
      baseModel({
        members: [],
        relationships: [],
        layout: layoutMetrics(0, 0),
      }),
    );
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBe(1);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });
});
