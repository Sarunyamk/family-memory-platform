import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type {
  AdminFamilyOption,
  AdminInvitationView,
  AdminRecoveryView,
  AdminUserView,
} from "../types";
import { AdminAccountsExplorer } from "./admin-accounts-explorer";
import { IssuedRecoveryNotice } from "./issued-recovery-notice";
import { IssuedInvitationNotice } from "@/components/invitations/issued-invitation-notice";

const familyId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";
const readyUserId = "55555555-5555-4555-8555-555555555555";
const invitationId = "33333333-3333-4333-8333-333333333333";
const recoveryId = "66666666-6666-4666-8666-666666666666";
const usedRecoveryId = "77777777-7777-4777-8777-777777777777";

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
  {
    userId: readyUserId,
    username: "recoveryready",
    status: "active",
    platformRole: null,
    accountRevision: 1,
    hasCredential: true,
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

const recoveries: AdminRecoveryView[] = [
  {
    recoveryId,
    userId: readyUserId,
    username: "recoveryready",
    status: "pending",
    expiresAt: "2027-01-01T12:00:00.000Z",
    createdAt: "2026-12-31T12:00:00.000Z",
  },
  {
    recoveryId: usedRecoveryId,
    userId: readyUserId,
    username: "recoveryready",
    status: "used",
    expiresAt: "2026-12-31T12:00:00.000Z",
    createdAt: "2026-12-30T12:00:00.000Z",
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
  it("renders account creation, user administration, invitation form/list, and recovery list", () => {
    const html = renderToStaticMarkup(
      <AdminAccountsExplorer
        initialUsers={users}
        initialInvitations={invitations}
        initialRecoveries={recoveries}
        families={families}
      />,
    );
    expect(html).toContain("สร้างบัญชีใหม่");
    expect(html).toContain('id="admin-create-username"');
    expect(html).toContain("บัญชีผู้ใช้");
    expect(html).toContain("somchai");
    expect(html).toContain("ยังไม่ตั้งรหัสผ่าน");
    expect(html).toContain("ตั้งเป็นผู้ดูแลระบบแพลตฟอร์ม");
    expect(html).toContain("ออกรหัสกู้คืน");
    expect(html).toContain("ออกคำเชิญให้ผู้ใช้");
    expect(html).toContain('id="admin-invite-target"');
    expect(html).toContain("คำเชิญ");
    expect(html).toContain("รอตอบรับ");
    expect(html).toContain("เพิกถอนคำเชิญ");
    expect(html).toContain("ออกคำเชิญใหม่");
    expect(html).toContain("ลิงก์กู้คืนบัญชี");
    expect(html).toContain("รอใช้");
    expect(html).toContain("ใช้แล้ว");
    expect(html.match(/>เพิกถอนลิงก์<\/button>/g)?.length).toBe(1);
    expect(html.match(/>ออกลิงก์กู้คืนใหม่<\/button>/g)?.length).toBe(1);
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

  it("renders issued recovery link/code once with dismiss control", () => {
    const html = renderToStaticMarkup(
      <IssuedRecoveryNotice
        issued={{
          recoveryId,
          userId: readyUserId,
          username: "recoveryready",
          linkToken: "test_recovery_token_1234567890",
          activationCode: "654321",
          expiresAt: "2027-01-01T12:00:00.000Z",
        }}
        onDismiss={() => undefined}
      />,
    );
    expect(html).toContain("ลิงก์กู้คืนถูกออกแล้ว");
    expect(html).toContain("ลิงก์และรหัสกู้คืนจะแสดงเพียงครั้งเดียว");
    expect(html).toContain("/recovery?token=test_recovery_token_1234567890");
    expect(html).toContain("654321");
    expect(html).toContain("recoveryready");
    expect(html).toContain("ซ่อนข้อมูลลิงก์กู้คืน");
  });
});
