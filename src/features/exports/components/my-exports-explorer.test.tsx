import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { MyExportView } from "../types";
import { MyExportsExplorer } from "./my-exports-explorer";

const BASE_EXPORT: MyExportView = {
  exportId: "11111111-1111-4111-8111-111111111111",
  kind: "user",
  format: "zip",
  status: "ready",
  familyId: null,
  createdAt: "2027-01-02T00:00:00.000Z",
  updatedAt: "2027-01-02T00:00:00.000Z",
  expiresAt: "2027-01-09T00:00:00.000Z",
  fileSize: 1234,
  invalidatedAt: null,
  invalidationReason: null,
  errorCode: null,
};

const CLOSED_PAGE_INFO = { nextCursor: null, hasMore: false };

describe("MyExportsExplorer", () => {
  it("renders the create action, reminder, and empty export list", () => {
    const html = renderToStaticMarkup(
      <MyExportsExplorer initialExports={[]} initialPageInfo={CLOSED_PAGE_INFO} />,
    );
    expect(html).toContain("สร้างไฟล์ส่งออกข้อมูล");
    expect(html).toContain("ภายใน 10 นาที");
    expect(html).toContain("ไม่สามารถเรียกคืนหรือลบออกจากอุปกรณ์ของคุณได้");
    expect(html).toContain("ยังไม่มีไฟล์ส่งออก");
    expect(html).not.toContain("โหลดเพิ่มเติม");
    expect(html).not.toContain("ดาวน์โหลดไฟล์ ZIP");
  });

  it("renders an active ready export with download controls and hides create until it expires", () => {
    const html = renderToStaticMarkup(
      <MyExportsExplorer initialExports={[BASE_EXPORT]} initialPageInfo={CLOSED_PAGE_INFO} />,
    );
    expect(html).toContain("ข้อมูลส่วนตัวของผู้ใช้ · ZIP");
    expect(html).toContain("พร้อมดาวน์โหลด");
    expect(html).toContain("1,234 ไบต์");
    expect(html).toContain("ดาวน์โหลดไฟล์ ZIP");
    expect(html).toContain("มีไฟล์ส่งออกที่ยังใช้งานอยู่แล้ว");
    expect(html).not.toContain(">สร้างไฟล์ส่งออกข้อมูล</button>");
    expect(html).not.toContain('role="alert"');
  });

  it("renders failed and expired exports without download controls and allows creating a new one", () => {
    const failed: MyExportView = {
      ...BASE_EXPORT,
      exportId: "22222222-2222-4222-8222-222222222222",
      status: "failed",
      errorCode: "export_failed",
      fileSize: null,
    };
    const expired: MyExportView = {
      ...BASE_EXPORT,
      exportId: "33333333-3333-4333-8333-333333333333",
      status: "expired",
      invalidatedAt: "2027-01-03T00:00:00.000Z",
      invalidationReason: "source_changed",
    };
    const html = renderToStaticMarkup(
      <MyExportsExplorer initialExports={[failed, expired]} initialPageInfo={CLOSED_PAGE_INFO} />,
    );
    expect(html).toContain("ล้มเหลว");
    expect(html).toContain("สร้างไฟล์ไม่สำเร็จ");
    expect(html).toContain("หมดอายุแล้ว");
    expect(html).toContain("ถูกยกเลิกเพราะข้อมูลต้นทางเปลี่ยน");
    expect(html).toContain(">สร้างไฟล์ส่งออกข้อมูล</button>");
    expect(html).not.toContain("ดาวน์โหลดไฟล์ ZIP");
    expect(html).not.toContain('role="alert"');
  });

  it("treats pending/processing exports as active with no download button and shows load more when available", () => {
    const pending: MyExportView = { ...BASE_EXPORT, status: "pending", fileSize: null };
    const processing: MyExportView = {
      ...BASE_EXPORT,
      exportId: "44444444-4444-4444-8444-444444444444",
      status: "processing",
    };
    const singleHtml = renderToStaticMarkup(
      <MyExportsExplorer initialExports={[pending]} initialPageInfo={CLOSED_PAGE_INFO} />,
    );
    expect(singleHtml).toContain("รอดำเนินการ");
    expect(singleHtml).not.toContain(">สร้างไฟล์ส่งออกข้อมูล</button>");
    expect(singleHtml).not.toContain("ดาวน์โหลดไฟล์ ZIP");

    const html = renderToStaticMarkup(
      <MyExportsExplorer
        initialExports={[processing]}
        initialPageInfo={{ nextCursor: "cursor-token", hasMore: true }}
      />,
    );
    expect(html).toContain("กำลังสร้างไฟล์");
    expect(html).toContain("โหลดเพิ่มเติม");
    expect(html).not.toContain(">สร้างไฟล์ส่งออกข้อมูล</button>");
    expect(html).not.toContain("ดาวน์โหลดไฟล์ ZIP");
  });
});
