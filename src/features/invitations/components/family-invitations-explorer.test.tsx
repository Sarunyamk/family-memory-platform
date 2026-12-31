import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FamilyInvitationView, FamilyUnlinkedMemberOption } from "../types";
import { FamilyInvitationsExplorer } from "./family-invitations-explorer";

const invitation: FamilyInvitationView = {
  invitationId: "11111111-1111-4111-8111-111111111111",
  familyId: "22222222-2222-4222-8222-222222222222",
  targetUserId: "33333333-3333-4333-8333-333333333333",
  targetUsername: "somchai",
  memberId: "44444444-4444-4444-8444-444444444444",
  memberNickname: "สมชาย",
  roles: ["family_viewer"],
  status: "pending",
  expiresAt: "2027-01-01T00:00:00.000Z",
  createdAt: "2026-12-31T00:00:00.000Z",
};

const members: FamilyUnlinkedMemberOption[] = [
  {
    memberId: "44444444-4444-4444-8444-444444444444",
    nickname: "สมชาย",
  },
];

describe("FamilyInvitationsExplorer", () => {
  it("renders the owner invitation form, no-directory note, and invitation list actions", () => {
    const html = renderToStaticMarkup(
      <FamilyInvitationsExplorer
        familyId={invitation.familyId}
        initialInvitations={[invitation]}
        members={members}
      />,
    );
    expect(html).toContain("เชิญผู้ใช้เข้าครอบครัว");
    expect(html).toContain("ระบบไม่มีรายชื่อหรือการค้นหาผู้ใช้");
    expect(html).toContain('id="family-invite-username"');
    expect(html).toContain('id="family-invite-member"');
    expect(html).toContain('id="family-invite-role-family_editor"');
    expect(html).toContain('id="family-invite-role-family_viewer"');
    expect(html).toContain("คำเชิญที่ออกไว้");
    expect(html).toContain("somchai");
    expect(html).toContain("สมชาย");
    expect(html).toContain("รอตอบรับ");
    expect(html).toContain("เพิกถอนคำเชิญ");
    expect(html).toContain("ออกคำเชิญใหม่");
  });
});
