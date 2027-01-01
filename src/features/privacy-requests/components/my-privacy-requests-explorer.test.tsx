import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { MyPrivacyRequestView } from "../types";
import { MyPrivacyRequestsExplorer } from "./my-privacy-requests-explorer";

const BASE_REQUEST: MyPrivacyRequestView = {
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
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
  slaTargetAt: "2027-01-08T00:00:00.000Z",
  firstResponseAt: null,
  resolvedAt: null,
  outcomeCode: null,
  outcomeSummary: null,
  requestRevision: 1,
};

describe("MyPrivacyRequestsExplorer", () => {
  it("renders the create form and an empty own-request list state", () => {
    const html = renderToStaticMarkup(<MyPrivacyRequestsExplorer initialRequests={[]} />);
    expect(html).toContain("ยื่นคำขอใหม่");
    expect(html).toContain("คำขอของคุณ");
    expect(html).toContain("ยังไม่มีคำขอความเป็นส่วนตัว");
    expect(html).toContain("ส่งคำขอความเป็นส่วนตัว");
    expect(html).toContain("7 วันตามปฏิทิน");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders an open request with status, SLA target, and withdraw controls", () => {
    const html = renderToStaticMarkup(
      <MyPrivacyRequestsExplorer initialRequests={[BASE_REQUEST]} />,
    );
    expect(html).toContain("ขอแก้ไขข้อมูล");
    expect(html).toContain("รับเรื่องแล้ว");
    expect(html).toContain("ขอแก้ไขชื่อเล่น");
    expect(html).toContain("เป้าหมายตอบกลับภายใน");
    expect(html).toContain("2027");
    expect(html.match(/>ยกเลิกคำขอ</g)?.length).toBe(1);
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders awaiting-requester help and closed outcome details without withdraw controls", () => {
    const closedResolved: MyPrivacyRequestView = {
      ...BASE_REQUEST,
      requestId: "33333333-3333-4333-8333-333333333333",
      type: "access_export",
      summary: null,
      state: "resolved",
      resolvedAt: "2027-01-02T03:00:00.000Z",
      outcomeCode: "export_ready",
      outcomeSummary: "พร้อมดาวน์โหลดแล้ว",
      requestRevision: 3,
    };
    const awaiting: MyPrivacyRequestView = {
      ...BASE_REQUEST,
      requestId: "44444444-4444-4444-8444-444444444444",
      type: "other",
      summary: null,
      state: "awaiting_requester",
      requestRevision: 2,
    };
    const html = renderToStaticMarkup(
      <MyPrivacyRequestsExplorer initialRequests={[awaiting, closedResolved]} />,
    );
    expect(html).toContain("รอข้อมูลเพิ่มเติม");
    expect(html).toContain("รอข้อมูลหรือการยืนยันตัวตนเพิ่มเติมจากคุณ");
    expect(html).toContain("เสร็จสิ้น");
    expect(html).toContain("ผลการพิจารณา");
    expect(html).toContain("พร้อมดาวน์โหลดแล้ว");
    expect(html).toContain("ปิดคำขอเมื่อ");
    expect(html.match(/>ยกเลิกคำขอ</g)?.length).toBe(1);
  });
});
