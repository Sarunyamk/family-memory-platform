import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AccessGroupOption, AccessMember, CapabilityOverrideView } from "../types";
import { AccessExplorer } from "./access-explorer";

const familyId = "11111111-1111-4111-8111-111111111111";
const ownerId = "22222222-2222-4222-8222-222222222222";
const editorId = "33333333-3333-4333-8333-333333333333";
const viewerId = "44444444-4444-4444-8444-444444444444";
const groupId = "55555555-5555-4555-8555-555555555555";

const members: AccessMember[] = [
  {
    userId: ownerId,
    username: "owner1",
    status: "active",
    roles: ["family_owner"],
    joinedAt: "2026-12-31T00:00:00.000Z",
  },
  {
    userId: editorId,
    username: "editor1",
    status: "active",
    roles: ["family_editor"],
    joinedAt: "2026-12-31T00:00:00.000Z",
  },
  {
    userId: viewerId,
    username: "viewer1",
    status: "active",
    roles: ["family_viewer"],
    joinedAt: "2026-12-31T00:00:00.000Z",
  },
];

const overrides: CapabilityOverrideView[] = [
  {
    overrideId: "66666666-6666-4666-8666-666666666666",
    familyId,
    userId: viewerId,
    capability: "group.manage",
    scope: "group",
    groupId,
    effect: "allow",
    reason: "ช่วยดูแลกลุ่ม",
    updatedByUserId: ownerId,
    updatedAt: "2026-12-31T00:00:00.000Z",
  },
];

const groups: AccessGroupOption[] = [
  {
    groupId,
    name: "กลุ่มทดสอบ",
    memberUserIds: [viewerId],
  },
];

function render(isSuperAdmin: boolean, initialMembers: readonly AccessMember[] = members) {
  return renderToStaticMarkup(
    <AccessExplorer
      familyId={familyId}
      isSuperAdmin={isSuperAdmin}
      initialMembers={initialMembers}
      initialOverrides={overrides}
      initialPageInfo={{ nextCursor: null, hasMore: false }}
      initialAuthorizationRevision={4}
      groups={groups}
      initialCreationGrants={[]}
    />,
  );
}

describe("AccessExplorer", () => {
  it("renders member roles, owner lock note, override form, and existing override list", () => {
    const html = render(false);
    expect(html).toContain("role ในครอบครัว");
    expect(html).toContain("owner1");
    expect(html).toContain("เจ้าของครอบครัวมีสิทธิ์เต็มและไม่สามารถเปลี่ยน role ผ่านฟอร์มนี้ได้");
    expect(html).toContain("ต้องมีเจ้าของครอบครัวอย่างน้อยหนึ่งคน จึงถอดเจ้าของครอบครัวคนสุดท้ายไม่ได้");
    expect(html).toContain("แต่งตั้งเป็นเจ้าของครอบครัว");
    expect(html).not.toContain("ถอด role เจ้าของครอบครัว");
    expect(html).toContain('id="access-role-33333333-3333-4333-8333-333333333333"');
    expect(html).toContain("สร้างหรือแก้ไข capability override");
    expect(html).toContain('id="access-override-target"');
    expect(html).toContain("capability override ในครอบครัว");
    expect(html).toContain("กลุ่มทดสอบ");
    expect(html).toContain("อนุญาต");
    expect(html).toContain("ช่วยดูแลกลุ่ม");
    expect(html).toContain("ลบ override");
    expect(html).toContain("สิทธิ์สร้างครอบครัวเพิ่ม");
  });

  it("excludes family owners from override targets for family owners but includes them for super admins", () => {
    const ownerView = render(false);
    expect(ownerView).not.toContain(`option value="${ownerId}"`);
    expect(ownerView).toContain("ไม่แสดงเจ้าของครอบครัวในรายการเป้าหมาย");
    const superAdminView = render(true);
    expect(superAdminView).toContain(`option value="${ownerId}"`);
    expect(superAdminView).not.toContain("ไม่แสดงเจ้าของครอบครัวในรายการเป้าหมาย");
  });

  it("shows owner demotion controls only when more than one owner exists", () => {
    const twoOwners = members.map((member) =>
      member.userId === editorId ? { ...member, roles: ["family_owner", "family_editor"] } : member,
    );
    const html = render(false, twoOwners);
    expect(html).not.toContain("ต้องมีเจ้าของครอบครัวอย่างน้อยหนึ่งคน จึงถอดเจ้าของครอบครัวคนสุดท้ายไม่ได้");
    expect(html.match(/ถอด role เจ้าของครอบครัว/g)?.length).toBe(2);
    expect(html).toContain("แต่งตั้งเป็นเจ้าของครอบครัว");
  });
});
