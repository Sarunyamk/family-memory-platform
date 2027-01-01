import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AdminPrivacyRequestView } from "../types";
import { AdminPrivacyRequestsExplorer } from "./admin-privacy-requests-explorer";

const BASE_REQUEST: AdminPrivacyRequestView = {
  requestId: "11111111-1111-4111-8111-111111111111",
  type: "correction",
  requesterKind: "user",
  requesterUserId: "22222222-2222-4222-8222-222222222222",
  subjectMemberId: null,
  familyId: null,
  submittedByUserId: "22222222-2222-4222-8222-222222222222",
  channel: "in_app_user",
  targetRefs: [],
  summary: "ขอแก้ไขชื่อเล่น",
  state: "received",
  assignedRole: null,
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
  slaTargetAt: "2027-01-08T00:00:00.000Z",
  firstResponseAt: null,
  resolvedAt: null,
  outcomeCode: null,
  outcomeSummary: null,
  requestRevision: 1,
};

const CLOSED_PAGE_INFO = { nextCursor: null, hasMore: false };

describe("AdminPrivacyRequestsExplorer", () => {
  it("renders filters, empty state, and all filter options", () => {
    const html = renderToStaticMarkup(
      <AdminPrivacyRequestsExplorer initialRequests={[]} initialPageInfo={CLOSED_PAGE_INFO} />,
    );
    expect(html).toContain('id="admin-privacy-filter-state"');
    expect(html).toContain('id="admin-privacy-filter-type"');
    expect(html).toContain('id="admin-privacy-filter-requester-kind"');
    expect(html).toContain("ทุกสถานะ");
    expect(html).toContain("ทุกประเภท");
    expect(html).toContain("ทุกช่องทาง");
    expect(html).toContain("ทุกประเภท");
    expect(html).toContain("ใช้ตัวกรอง");
    expect(html).toContain("ล้างตัวกรอง");
    expect(html).toContain("ไม่พบคำขอความเป็นส่วนตัว");
    expect(html).not.toContain("โหลดเพิ่มเติม");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders received user requests with triage only and blocks admin withdrawal", () => {
    const html = renderToStaticMarkup(
      <AdminPrivacyRequestsExplorer
        initialRequests={[BASE_REQUEST]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(html).toContain("ขอแก้ไขข้อมูล");
    expect(html).toContain("รับเรื่องแล้ว");
    expect(html).toContain("ผู้ใช้ในแอป");
    expect(html).toContain("ในแอป (ผู้ใช้)");
    expect(html).toContain("ขอแก้ไขชื่อเล่น");
    expect(html).toContain("เริ่มคัดกรอง");
    expect(html).not.toContain("เริ่มดำเนินการ");
    expect(html).not.toContain("ขอข้อมูลหรือการยืนยันตัวตนเพิ่มเติม");
    expect(html).not.toContain("ปิดคำขอเป็นเสร็จสิ้น");
    expect(html).not.toContain("ปฏิเสธคำขอ");
    expect(html).not.toContain(">ยกเลิกคำขอ (ผู้ส่งแทน)<");
    expect(html).toContain("คำขอของผู้ใช้ในแอปต้องให้เจ้าของคำขอเป็นผู้ยกเลิกเอง");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders triage contact controls: start, await-requester form, reject form, and withdrawal", () => {
    const html = renderToStaticMarkup(
      <AdminPrivacyRequestsExplorer
        initialRequests={[
          {
            ...BASE_REQUEST,
            requesterKind: "contact",
            channel: "email",
            requesterUserId: null,
            submittedByUserId: "33333333-3333-4333-8333-333333333333",
            state: "triage",
            assignedRole: "platform_super_admin",
            firstResponseAt: "2027-01-01T01:00:00.000Z",
            requestRevision: 2,
          },
        ]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(html).toContain("กำลังคัดกรอง");
    expect(html).toContain("ช่องทางติดต่อ/Ops");
    expect(html).toContain("อีเมล");
    expect(html).toContain("platform_super_admin");
    expect(html).toContain("เริ่มดำเนินการ");
    expect(html).toContain("ขอข้อมูลหรือการยืนยันตัวตนเพิ่มเติม");
    expect(html).toContain('id="admin-privacy-await-reason-11111111-1111-4111-8111-111111111111"');
    expect(html).toContain('maxLength="500"');
    expect(html).toContain("ปฏิเสธคำขอ");
    expect(html).toContain("ยกเลิกคำขอ (ผู้ส่งแทน)");
    expect(html).not.toContain(">เริ่มคัดกรอง<");
    expect(html).not.toContain("ปิดคำขอเป็นเสร็จสิ้น");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders in-progress member requests with resolve, reject, and withdrawal controls", () => {
    const html = renderToStaticMarkup(
      <AdminPrivacyRequestsExplorer
        initialRequests={[
          {
            ...BASE_REQUEST,
            requesterKind: "member_without_user",
            channel: "in_app_family",
            requesterUserId: null,
            subjectMemberId: "44444444-4444-4444-8444-444444444444",
            familyId: "55555555-5555-4555-8555-555555555555",
            submittedByUserId: "66666666-6666-4666-8666-666666666666",
            targetRefs: [{ resourceType: "member", resourceId: "member-1" }],
            state: "in_progress",
            assignedRole: "family_editor",
            requestRevision: 4,
          },
        ]}
        initialPageInfo={CLOSED_PAGE_INFO}
      />,
    );
    expect(html).toContain("กำลังดำเนินการ");
    expect(html).toContain("สมาชิกที่ไม่มีบัญชีผู้ใช้");
    expect(html).toContain("ในแอป (ครอบครัว)");
    expect(html).toContain("member:member-1");
    expect(html).toContain("ปิดคำขอเป็นเสร็จสิ้น");
    expect(html).toContain('id="admin-privacy-resolve-code-11111111-1111-4111-8111-111111111111"');
    expect(html).toContain(
      'id="admin-privacy-resolve-summary-11111111-1111-4111-8111-111111111111"',
    );
    expect(html).toContain("ปฏิเสธคำขอ");
    expect(html).toContain("ยกเลิกคำขอ (ผู้ส่งแทน)");
    expect(html).not.toContain(">เริ่มดำเนินการ<");
    expect(html).not.toContain("ขอข้อมูลหรือการยืนยันตัวตนเพิ่มเติม");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders closed requests without actions and shows load-more when a next page exists", () => {
    const html = renderToStaticMarkup(
      <AdminPrivacyRequestsExplorer
        initialRequests={[
          {
            ...BASE_REQUEST,
            state: "resolved",
            assignedRole: "platform_super_admin",
            resolvedAt: "2027-01-02T03:00:00.000Z",
            outcomeCode: "export_ready",
            outcomeSummary: "พร้อมดาวน์โหลดแล้ว",
            requestRevision: 5,
          },
        ]}
        initialPageInfo={{ nextCursor: "cursor-token", hasMore: true }}
      />,
    );
    expect(html).toContain("เสร็จสิ้น");
    expect(html).toContain("export_ready");
    expect(html).toContain("พร้อมดาวน์โหลดแล้ว");
    expect(html).toContain("ปิดคำขอเมื่อ");
    expect(html).toContain("คำขอปิดแล้ว ไม่สามารถแก้ไขหรือเปลี่ยนสถานะได้");
    expect(html).toContain("โหลดเพิ่มเติม");
    expect(html).not.toContain("ดำเนินการกับคำขอ");
    expect(html).not.toContain(">ยกเลิกคำขอ (ผู้ส่งแทน)<");
    expect(html).not.toContain(">ปฏิเสธคำขอ<");
    expect(html).not.toContain(">เริ่มคัดกรอง<");
  });
});
