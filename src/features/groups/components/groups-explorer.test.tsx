import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { GroupSummaryView } from "../types";
import { GroupsExplorer } from "./groups-explorer";

const group: GroupSummaryView = {
  groupId: "11111111-1111-4111-8111-111111111111",
  familyId: "22222222-2222-4222-8222-222222222222",
  name: "กลุ่มญาติผู้ใหญ่",
  description: "พูดคุยเรื่องสุขภาพ",
  owner: { userId: "33333333-3333-4333-8333-333333333333", username: "owner1" },
  memberCount: 3,
  groupRevision: 2,
  canManage: true,
};

describe("GroupsExplorer", () => {
  it("renders the create form and editable group details for managers", () => {
    const html = renderToStaticMarkup(
      <GroupsExplorer
        familyId="22222222-2222-4222-8222-222222222222"
        initialGroups={[group]}
        canCreate
      />,
    );
    expect(html).toContain("สร้างกลุ่มใหม่");
    expect(html).toContain('id="group-create-name"');
    expect(html).toContain("กลุ่มญาติผู้ใหญ่");
    expect(html).toContain("พูดคุยเรื่องสุขภาพ");
    expect(html).toContain("owner1");
    expect(html).toContain("3 สมาชิก");
    expect(html).toContain("แก้ไขชื่อ/คำอธิบาย");
  });

  it("renders the read-only note and hides create/edit controls for non-managers", () => {
    const html = renderToStaticMarkup(
      <GroupsExplorer
        familyId="22222222-2222-4222-8222-222222222222"
        initialGroups={[{ ...group, canManage: false }]}
        canCreate={false}
      />,
    );
    expect(html).not.toContain('id="group-create-name"');
    expect(html).not.toContain("แก้ไขชื่อ/คำอธิบาย");
    expect(html).toContain("คุณดูรายชื่อกลุ่มได้ แต่แก้ไขได้เฉพาะผู้มีสิทธิ์จัดการกลุ่ม");
    expect(html).toContain("กลุ่มญาติผู้ใหญ่");
  });
});
