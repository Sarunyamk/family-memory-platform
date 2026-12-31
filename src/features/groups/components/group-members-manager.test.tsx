import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { GroupDetailView } from "../types";
import { GroupMembersManager } from "./group-members-manager";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const group: GroupDetailView = {
  groupId: "11111111-1111-4111-8111-111111111111",
  familyId: "22222222-2222-4222-8222-222222222222",
  name: "กลุ่มผู้ใหญ่",
  description: "พูดคุยเรื่องสุขภาพ",
  groupRevision: 3,
  ownerUserId: "33333333-3333-4333-8333-333333333333",
  members: [
    {
      userId: "33333333-3333-4333-8333-333333333333",
      username: "owner1",
      roles: ["group_owner"],
    },
    {
      userId: "44444444-4444-4444-8444-444444444444",
      username: "member1",
      roles: ["group_viewer"],
    },
  ],
};

describe("GroupMembersManager", () => {
  it("renders owner, member role controls, and candidate add form", () => {
    const html = renderToStaticMarkup(
      <GroupMembersManager
        familyId={group.familyId}
        groupId={group.groupId}
        initialGroup={group}
        candidates={[
          { userId: "33333333-3333-4333-8333-333333333333", username: "owner1" },
          { userId: "44444444-4444-4444-8444-444444444444", username: "member1" },
          { userId: "55555555-5555-4555-8555-555555555555", username: "candidate1" },
        ]}
      />,
    );
    expect(html).toContain("เจ้าของกลุ่ม");
    expect(html).toContain("owner1");
    expect(html).toContain("member1");
    expect(html).toContain('id="group-member-role-44444444-4444-4444-8444-444444444444"');
    expect(html).toContain("บันทึก role");
    expect(html).toContain("นำออกจากกลุ่ม");
    expect(html).toContain('id="group-owner-user"');
    expect(html).toContain('id="group-add-member-user"');
    expect(html).toContain("candidate1");
    expect(html).toContain("ลบกลุ่ม");
    expect(html).not.toContain("group-member-role-33333333-3333-4333-8333-333333333333");
  });
});
