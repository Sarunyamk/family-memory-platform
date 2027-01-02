import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CreationGrantSection } from "./creation-grant-section";

const familyId = "11111111-1111-4111-8111-111111111111";

describe("CreationGrantSection", () => {
  it("renders the issue form and an empty list", () => {
    const html = renderToStaticMarkup(
      <CreationGrantSection familyId={familyId} initialGrants={[]} />,
    );
    expect(html).toContain("สิทธิ์สร้างครอบครัวเพิ่ม");
    expect(html).toContain('id="creation-grant-username"');
    expect(html).toContain("ออกสิทธิ์สร้างครอบครัว");
    expect(html).toContain("ยังไม่มีสิทธิ์สร้างครอบครัว");
  });

  it("renders issued grants with status and revoke only for unused grants", () => {
    const html = renderToStaticMarkup(
      <CreationGrantSection
        familyId={familyId}
        initialGrants={[
          {
            grantId: "22222222-2222-4222-8222-222222222222",
            issuedToUserId: "33333333-3333-4333-8333-333333333333",
            issuedToUsername: "somchai",
            status: "unused",
            createdAt: "2027-01-02T00:00:00.000Z",
            consumedAt: null,
            revokedAt: null,
          },
          {
            grantId: "44444444-4444-4444-8444-444444444444",
            issuedToUserId: "55555555-5555-4555-8555-555555555555",
            issuedToUsername: "malee",
            status: "used",
            createdAt: "2027-01-01T00:00:00.000Z",
            consumedAt: "2027-01-01T01:00:00.000Z",
            revokedAt: null,
          },
        ]}
      />,
    );
    expect(html).toContain("ผู้รับ: somchai");
    expect(html).toContain("ยังไม่ใช้");
    expect(html).toContain("ผู้รับ: malee");
    expect(html).toContain("ใช้แล้ว");
    expect(html.match(/เพิกถอนสิทธิ์/g)?.length).toBe(1);
  });
});
