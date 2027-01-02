import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FamilyExportView } from "../types";
import { FamilyExportsExplorer } from "./family-exports-explorer";

const FAMILY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CLOSED_PAGE_INFO = { nextCursor: null, hasMore: false };
const BASE_EXPORT: FamilyExportView = {
  exportId: "11111111-1111-4111-8111-111111111111",
  kind: "family",
  format: "zip",
  status: "ready",
  familyId: FAMILY_ID,
  createdAt: "2027-01-02T00:00:00.000Z",
  updatedAt: "2027-01-02T00:00:00.000Z",
  expiresAt: "2027-01-09T00:00:00.000Z",
  fileSize: 2048,
  invalidatedAt: null,
  invalidationReason: null,
  errorCode: null,
};

describe("FamilyExportsExplorer", () => {
  it("renders the create action, reminder, and empty list", () => {
    const html = renderToStaticMarkup(
      <FamilyExportsExplorer
        familyId={FAMILY_ID}
        initialExports={[]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(html).toContain("สร้างไฟล์ส่งออกข้อมูลครอบครัว");
    expect(html).toContain("ภายใน 10 นาที");
    expect(html).toContain("ไม่สามารถเรียกคืนหรือลบออกจากอุปกรณ์ของคุณได้");
    expect(html).toContain("ยังไม่มีไฟล์ส่งออกของครอบครัว");
    expect(html).not.toContain("โหลดเพิ่มเติม");
    expect(html).not.toContain("ดาวน์โหลดไฟล์ ZIP");
  });

  it("renders an active ready family export with download controls and hides create", () => {
    const html = renderToStaticMarkup(
      <FamilyExportsExplorer
        familyId={FAMILY_ID}
        initialExports={[BASE_EXPORT]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(html).toContain("ข้อมูลครอบครัว · ZIP");
    expect(html).toContain("พร้อมดาวน์โหลด");
    expect(html).toContain("2,048 ไบต์");
    expect(html).toContain("ดาวน์โหลดไฟล์ ZIP");
    expect(html).toContain("มีไฟล์ส่งออกที่ยังใช้งานอยู่แล้ว");
    expect(html).not.toContain(">สร้างไฟล์ส่งออกข้อมูลครอบครัว</button>");
    expect(html).not.toContain('role="alert"');
  });

  it("renders failed and expired exports without download controls and allows creating again", () => {
    const failed: FamilyExportView = {
      ...BASE_EXPORT,
      exportId: "22222222-2222-4222-8222-222222222222",
      status: "failed",
      errorCode: "export_failed",
      fileSize: null,
    };
    const expired: FamilyExportView = {
      ...BASE_EXPORT,
      exportId: "33333333-3333-4333-8333-333333333333",
      status: "expired",
      invalidatedAt: "2027-01-03T00:00:00.000Z",
      invalidationReason: "source_changed",
    };
    const html = renderToStaticMarkup(
      <FamilyExportsExplorer
        familyId={FAMILY_ID}
        initialExports={[failed, expired]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(html).toContain("ล้มเหลว");
    expect(html).toContain("สร้างไฟล์ไม่สำเร็จ");
    expect(html).toContain("หมดอายุแล้ว");
    expect(html).toContain("ถูกยกเลิกเพราะข้อมูลต้นทางหรือสิทธิ์เปลี่ยนไป");
    expect(html).toContain(">สร้างไฟล์ส่งออกข้อมูลครอบครัว</button>");
    expect(html).not.toContain("ดาวน์โหลดไฟล์ ZIP");
    expect(html).not.toContain('role="alert"');
  });

  it("treats pending and processing exports as active without download controls", () => {
    const pending: FamilyExportView = { ...BASE_EXPORT, status: "pending", fileSize: null };
    const processing: FamilyExportView = {
      ...BASE_EXPORT,
      exportId: "44444444-4444-4444-8444-444444444444",
      status: "processing",
    };
    const pendingHtml = renderToStaticMarkup(
      <FamilyExportsExplorer
        familyId={FAMILY_ID}
        initialExports={[pending]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(pendingHtml).toContain("รอดำเนินการ");
    expect(pendingHtml).not.toContain(">สร้างไฟล์ส่งออกข้อมูลครอบครัว</button>");
    expect(pendingHtml).not.toContain("ดาวน์โหลดไฟล์ ZIP");
    const processingHtml = renderToStaticMarkup(
      <FamilyExportsExplorer
        familyId={FAMILY_ID}
        initialExports={[processing]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(processingHtml).toContain("กำลังสร้างไฟล์");
    expect(processingHtml).not.toContain(">สร้างไฟล์ส่งออกข้อมูลครอบครัว</button>");
    expect(processingHtml).not.toContain("ดาวน์โหลดไฟล์ ZIP");
  });

  it("shows the load more control when more family exports are available", () => {
    const html = renderToStaticMarkup(
      <FamilyExportsExplorer
        familyId={FAMILY_ID}
        initialExports={[BASE_EXPORT]}
        initialPageInfo={{ nextCursor: "cursor-token", hasMore: true }}
      />,
    );
    expect(html).toContain("โหลดเพิ่มเติม");
    expect(html).not.toContain('role="alert"');
  });
});
