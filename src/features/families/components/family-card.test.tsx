import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ViewerFamilyContext } from "@/server/families/viewer-context";
import { FamilyCard } from "./family-card";

const family: ViewerFamilyContext = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "ครอบครัวทดสอบ",
  timezone: "Asia/Bangkok",
  roles: ["family_viewer"],
  capabilities: [],
};

describe("FamilyCard", () => {
  it("shows the quota/storage link to every family member and hides manager links", () => {
    const html = renderToStaticMarkup(<FamilyCard family={family} canManage={false} />);
    expect(html).toContain('href="/families/11111111-1111-4111-8111-111111111111/quotas"');
    expect(html).toContain("โควตาและพื้นที่จัดเก็บ");
    expect(html).not.toContain("/settings");
    expect(html).not.toContain("/access");
    expect(html).not.toContain("/invitations");
    expect(html).not.toContain("/audit");
    expect(html).not.toContain("/privacy-requests");
  });

  it("shows the family privacy request link to Family Owners/Editors only", () => {
    const editorHtml = renderToStaticMarkup(
      <FamilyCard family={{ ...family, roles: ["family_editor"] }} canManage={false} />,
    );
    expect(editorHtml).toContain(
      'href="/families/11111111-1111-4111-8111-111111111111/privacy-requests"',
    );
    expect(editorHtml).toContain("คำขอความเป็นส่วนตัว");
    expect(editorHtml).not.toContain("/settings");
    const ownerHtml = renderToStaticMarkup(
      <FamilyCard family={{ ...family, roles: ["family_owner"] }} canManage />,
    );
    expect(ownerHtml).toContain("/privacy-requests");
    expect(ownerHtml).toContain("/settings");
  });

  it("shows the family export link only to owners with the export.family capability", () => {
    const ownerWithCapability = renderToStaticMarkup(
      <FamilyCard
        family={{
          ...family,
          roles: ["family_owner"],
          capabilities: ["export.family"],
        }}
        canManage={false}
      />,
    );
    expect(ownerWithCapability).toContain(
      'href="/families/11111111-1111-4111-8111-111111111111/exports"',
    );
    expect(ownerWithCapability).toContain("ส่งออกข้อมูลครอบครัว");
    const ownerDenied = renderToStaticMarkup(
      <FamilyCard family={{ ...family, roles: ["family_owner"], capabilities: [] }} />,
    );
    expect(ownerDenied).not.toContain("/exports");
    const viewerWithCapability = renderToStaticMarkup(
      <FamilyCard
        family={{ ...family, roles: ["family_viewer"], capabilities: ["export.family"] }}
      />,
    );
    expect(viewerWithCapability).not.toContain("/exports");
  });

  it("shows settings, access, and audit links to managers", () => {
    const html = renderToStaticMarkup(<FamilyCard family={family} canManage />);
    expect(html).toContain('href="/families/11111111-1111-4111-8111-111111111111/quotas"');
    expect(html).toContain('href="/families/11111111-1111-4111-8111-111111111111/settings"');
    expect(html).toContain('href="/families/11111111-1111-4111-8111-111111111111/access"');
    expect(html).toContain("สิทธิ์และบทบาท");
    expect(html).toContain('href="/families/11111111-1111-4111-8111-111111111111/invitations"');
    expect(html).toContain("คำเชิญในครอบครัว");
    expect(html).toContain('href="/families/11111111-1111-4111-8111-111111111111/audit"');
  });
});
