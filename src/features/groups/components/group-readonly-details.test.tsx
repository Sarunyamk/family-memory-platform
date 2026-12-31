import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GroupReadOnlyDetails } from "./group-readonly-details";

describe("GroupReadOnlyDetails", () => {
  it("renders members, owner, tree root labels, and the read-only note without forms", () => {
    const html = renderToStaticMarkup(
      <GroupReadOnlyDetails
        members={[
          {
            userId: "11111111-1111-4111-8111-111111111111",
            username: "owner1",
            roles: ["group_owner"],
          },
          {
            userId: "22222222-2222-4222-8222-222222222222",
            username: "member1",
            roles: ["group_viewer"],
          },
        ]}
        ownerUserId="11111111-1111-4111-8111-111111111111"
        memberOptions={[
          {
            memberId: "33333333-3333-4333-8333-333333333333",
            nickname: "สมชาย",
            alias: null,
          },
        ]}
        rootMemberIds={["33333333-3333-4333-8333-333333333333"]}
      />,
    );
    expect(html).toContain("คุณเป็นสมาชิกกลุ่มนี้ จึงดูข้อมูลกลุ่มได้แต่ไม่สามารถแก้ไขได้");
    expect(html).toContain("owner1");
    expect(html).toContain("member1");
    expect(html).toContain("เจ้าของกลุ่ม");
    expect(html).toContain("สมชาย");
    expect(html).not.toContain("<select");
    expect(html).not.toContain("บันทึก role");
  });
});
