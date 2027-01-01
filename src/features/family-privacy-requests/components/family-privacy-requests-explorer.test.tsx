import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FamilyPrivacyMemberOption, FamilyPrivacyRequestView } from "../types";
import { FamilyPrivacyRequestsExplorer } from "./family-privacy-requests-explorer";

const FAMILY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const MEMBERS: FamilyPrivacyMemberOption[] = [
  { memberId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", nickname: "ลุงสมชาย" },
  { memberId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", nickname: "ป้าสมศรี" },
];

const BASE_REQUEST: FamilyPrivacyRequestView = {
  requestId: "11111111-1111-4111-8111-111111111111",
  type: "correction",
  requesterKind: "member_without_user",
  requesterUserId: null,
  subjectMemberId: MEMBERS[0]?.memberId ?? null,
  familyId: FAMILY_ID,
  submittedByUserId: "22222222-2222-4222-8222-222222222222",
  channel: "in_app_family",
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

describe("FamilyPrivacyRequestsExplorer", () => {
  it("shows the empty-members state without a create form and an empty request list", () => {
    const html = renderToStaticMarkup(
      <FamilyPrivacyRequestsExplorer familyId={FAMILY_ID} initialRequests={[]} members={[]} />,
    );
    expect(html).toContain("ไม่มีสมาชิกที่ไม่มีบัญชีผู้ใช้");
    expect(html).not.toContain('id="family-privacy-request-member"');
    expect(html).not.toContain('id="family-privacy-request-type"');
    expect(html).toContain("ยังไม่มีคำขอความเป็นส่วนตัวของสมาชิก");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders the create form with unlinked member/type options and bounded summary", () => {
    const html = renderToStaticMarkup(
      <FamilyPrivacyRequestsExplorer familyId={FAMILY_ID} initialRequests={[]} members={MEMBERS} />,
    );
    expect(html).toContain('id="family-privacy-request-member"');
    expect(html).toContain("ลุงสมชาย");
    expect(html).toContain("ป้าสมศรี");
    expect(html).toContain('id="family-privacy-request-type"');
    for (const value of [
      "access_export",
      "correction",
      "deletion",
      "hide",
      "consent_withdraw",
      "other",
    ]) {
      expect(html).toContain(`value="${value}"`);
    }
    expect(html).toContain('id="family-privacy-request-summary"');
    expect(html).toContain('maxLength="1000"');
    expect(html).toContain("ส่งคำขอแทนสมาชิก");
    expect(html).toContain("ยังไม่มีคำขอความเป็นส่วนตัวของสมาชิก");
  });

  it("renders a received request with triage and withdraw controls", () => {
    const html = renderToStaticMarkup(
      <FamilyPrivacyRequestsExplorer
        familyId={FAMILY_ID}
        initialRequests={[BASE_REQUEST]}
        members={MEMBERS}
      />,
    );
    expect(html).toContain("ขอแก้ไขข้อมูล");
    expect(html).toContain("รับเรื่องแล้ว");
    expect(html).toContain("ขอแก้ไขชื่อเล่น");
    expect(html).toContain("เป้าหมายตอบกลับภายใน");
    expect(html).toContain("เริ่มคัดกรองคำขอ");
    expect(html).toContain(">ยกเลิกคำขอ<");
    expect(html).toContain("ส่งคำขอแล้ว รอผู้ดูแลระบบหรือผู้รับผิดชอบคัดกรอง");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders a triaged request with withdraw only", () => {
    const html = renderToStaticMarkup(
      <FamilyPrivacyRequestsExplorer
        familyId={FAMILY_ID}
        initialRequests={[
          {
            ...BASE_REQUEST,
            state: "triage",
            firstResponseAt: "2027-01-01T01:00:00.000Z",
            requestRevision: 2,
          },
        ]}
        members={MEMBERS}
      />,
    );
    expect(html).toContain("กำลังคัดกรอง");
    expect(html).toContain("คำขออยู่ระหว่างการคัดกรอง");
    expect(html).toContain(">ยกเลิกคำขอ<");
    expect(html).not.toContain(">เริ่มคัดกรองคำขอ<");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders a closed request with outcome and no actions", () => {
    const html = renderToStaticMarkup(
      <FamilyPrivacyRequestsExplorer
        familyId={FAMILY_ID}
        initialRequests={[
          {
            ...BASE_REQUEST,
            state: "resolved",
            resolvedAt: "2027-01-02T03:00:00.000Z",
            outcomeCode: "export_ready",
            outcomeSummary: "พร้อมสำหรับครอบครัว",
            requestRevision: 4,
          },
        ]}
        members={MEMBERS}
      />,
    );
    expect(html).toContain("เสร็จสิ้น");
    expect(html).toContain("ผลการพิจารณา");
    expect(html).toContain("พร้อมสำหรับครอบครัว");
    expect(html).toContain("ปิดคำขอเมื่อ");
    expect(html).toContain("คำขอปิดแล้ว ไม่สามารถแก้ไขหรือเปลี่ยนสถานะได้");
    expect(html).not.toContain(">เริ่มคัดกรองคำขอ<");
    expect(html).not.toContain(">ยกเลิกคำขอ<");
  });
});
