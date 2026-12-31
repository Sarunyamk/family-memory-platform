import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AdminFamilyOption, AdminInvitationView, AdminUserView } from "../types";
import { AdminAccountsExplorer } from "./admin-accounts-explorer";
import { IssuedInvitationNotice } from "@/components/invitations/issued-invitation-notice";

const familyId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";
const invitationId = "33333333-3333-4333-8333-333333333333";

const users: AdminUserView[] = [
  {
    userId,
    username: "somchai",
    status: "active",
    platformRole: null,
    accountRevision: 2,
    hasCredential: false,
    memberships: [],
  },
];

const invitations: AdminInvitationView[] = [
  {
    invitationId,
    familyId,
    familyName: "ครอบครัวทดสอบ",
    targetUserId: userId,
    targetUsername: "somchai",
    memberId: null,
    memberNickname: null,
    roles: ["family_viewer"],
    status: "pending",
    expiresAt: "2027-01-01T00:00:00.000Z",
    createdAt: "2026-12-31T00:00:00.000Z",
  },
];

const families: AdminFamilyOption[] = [
  {
    familyId,
    name: "ครอบครัวทดสอบ",
    members: [
      { memberId: "44444444-4444-4444-8444-444444444444", nickname: "สมชาย", ownerUserId: null },
    ],
  },
];

describe("AdminAccountsExplorer", () => {
  it("renders account creation, user administration, invitation form, and invitation list", () => {
    const html = renderToStaticMarkup(
      <AdminAccountsExplorer
        initialUsers={users}
        initialInvitations={invitations}
        families={families}
      />,
    );
    expect(html).toContain("สร้างบัญชีใหม่");
    expect(html).toContain('id="admin-create-username"');
    expect(html).toContain("บัญชีผู้ใช้");
    expect(html).toContain("somchai");
    expect(html).toContain("ยังไม่ตั้งรหัสผ่าน");
    expect(html).toContain("ตั้งเป็นผู้ดูแลระบบแพลตฟอร์ม");
    expect(html).toContain("ออกคำเชิญให้ผู้ใช้");
    expect(html).toContain('id="admin-invite-target"');
    expect(html).toContain("คำเชิญ");
    expect(html).toContain("รอตอบรับ");
    expect(html).toContain("เพิกถอนคำเชิญ");
    expect(html).toContain("ออกคำเชิญใหม่");
  });

  it("renders issued invitation link/code once with dismiss control", () => {
    const html = renderToStaticMarkup(
      <IssuedInvitationNotice
        issued={{
          invitationId,
          expiresAt: "2027-01-01T00:00:00.000Z",
          linkToken: "test_link_token_1234567890",
          activationCode: "123456",
        }}
        onDismiss={() => undefined}
      />,
    );
    expect(html).toContain("คำเชิญถูกออกแล้ว");
    expect(html).toContain("ลิงก์และรหัสเปิดใช้งานจะแสดงเพียงครั้งเดียว");
    expect(html).toContain("/invite?token=test_link_token_1234567890");
    expect(html).toContain("123456");
    expect(html).toContain("ซ่อนข้อมูลคำเชิญ");
  });
});
