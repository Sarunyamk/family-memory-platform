import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GroupLeaveControl } from "./group-leave-control";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("GroupLeaveControl", () => {
  it("shows the leave button for a non-owner group member", () => {
    const html = renderToStaticMarkup(
      <GroupLeaveControl
        familyId="11111111-1111-4111-8111-111111111111"
        groupId="22222222-2222-4222-8222-222222222222"
        groupRevision={2}
        isOwner={false}
      />,
    );
    expect(html).toContain("ออกจากกลุ่ม");
    expect(html).toContain(">ออกจากกลุ่ม</button>");
    expect(html).not.toContain("เจ้าของกลุ่มต้องมอบหมายเจ้าของคนใหม่ก่อนจึงจะออกจากกลุ่มได้");
  });

  it("shows the owner guard note instead of the leave button for a group owner", () => {
    const html = renderToStaticMarkup(
      <GroupLeaveControl
        familyId="11111111-1111-4111-8111-111111111111"
        groupId="22222222-2222-4222-8222-222222222222"
        groupRevision={2}
        isOwner
      />,
    );
    expect(html).toContain("เจ้าของกลุ่มต้องมอบหมายเจ้าของคนใหม่ก่อนจึงจะออกจากกลุ่มได้");
    expect(html).not.toContain(">ออกจากกลุ่ม</button>");
  });
});
