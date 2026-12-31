import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GroupTreeRootSection } from "./group-tree-root-section";

const options = [
  { memberId: "11111111-1111-4111-8111-111111111111", nickname: "สมชาย", alias: "ชาย" },
  { memberId: "22222222-2222-4222-8222-222222222222", nickname: "สมหญิง", alias: null },
];

describe("GroupTreeRootSection", () => {
  it("renders root selectors and current roots for managers", () => {
    const html = renderToStaticMarkup(
      <GroupTreeRootSection
        familyId="33333333-3333-4333-8333-333333333333"
        groupId="44444444-4444-4444-8444-444444444444"
        initialTreeRevision={2}
        initialRootMemberIds={["11111111-1111-4111-8111-111111111111"]}
        memberOptions={options}
        canManage
      />,
    );
    expect(html).toContain("จุดเริ่มต้นผังของกลุ่ม");
    expect(html).toContain('id="group-tree-root-primary"');
    expect(html).toContain('id="group-tree-root-secondary"');
    expect(html).toContain("สมชาย");
    expect(html).toContain("สมชาย (ชาย)");
    expect(html).toContain("บันทึกจุดเริ่มต้นผัง");
  });

  it("shows current roots and a read-only note when the actor cannot manage roots", () => {
    const html = renderToStaticMarkup(
      <GroupTreeRootSection
        familyId="33333333-3333-4333-8333-333333333333"
        groupId="44444444-4444-4444-8444-444444444444"
        initialTreeRevision={2}
        initialRootMemberIds={[]}
        memberOptions={options}
        canManage={false}
      />,
    );
    expect(html).not.toContain('id="group-tree-root-primary"');
    expect(html).toContain("ยังไม่ได้กำหนดจุดเริ่มต้นผังของกลุ่ม");
    expect(html).toContain("เฉพาะเจ้าของกลุ่มหรือผู้มีสิทธิ์จัดการจุดเริ่มต้นผังจึงจะแก้ไขได้");
  });
});
