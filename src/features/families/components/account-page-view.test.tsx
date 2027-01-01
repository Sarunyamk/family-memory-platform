import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ViewerContext } from "@/server/families/viewer-context";
import { AccountPageView } from "./account-page-view";

const viewer: ViewerContext = {
  user: { id: "11111111-1111-4111-8111-111111111111", username: "somchai", platformRole: null },
  families: [],
};

describe("AccountPageView", () => {
  it("links to the own recovery codes management page without exposing any codes", () => {
    const html = renderToStaticMarkup(<AccountPageView viewer={viewer} displayName="สมชาย" />);
    expect(html).toContain("รหัสกู้คืนบัญชี");
    expect(html).toContain('href="/account/recovery-codes"');
    expect(html).toContain("จัดการรหัสกู้คืนบัญชี");
    expect(html).not.toContain("ชุดรหัสกู้คืนถูกสร้างแล้ว");
  });

  it("links to the own privacy requests page for every active user", () => {
    const html = renderToStaticMarkup(<AccountPageView viewer={viewer} displayName="สมชาย" />);
    expect(html).toContain("คำขอความเป็นส่วนตัว");
    expect(html).toContain('href="/account/privacy-requests"');
    expect(html).toContain("จัดการคำขอความเป็นส่วนตัว");
  });

  it("links to the own data export page for every active user", () => {
    const html = renderToStaticMarkup(<AccountPageView viewer={viewer} displayName="สมชาย" />);
    expect(html).toContain("ส่งออกข้อมูลของฉัน");
    expect(html).toContain('href="/account/exports"');
    expect(html).toContain("จัดการการส่งออกข้อมูล");
  });

  it("links Super Admin viewers to account and storage administration pages", () => {
    const html = renderToStaticMarkup(
      <AccountPageView
        viewer={{
          ...viewer,
          user: { ...viewer.user, platformRole: "platform_super_admin" },
        }}
        displayName="ผู้ดูแล"
      />,
    );
    expect(html).toContain("พื้นที่จัดเก็บแพลตฟอร์ม");
    expect(html).toContain('href="/admin/storage"');
    expect(html).toContain("จัดการพื้นที่จัดเก็บ");
    expect(html).toContain('href="/admin/accounts"');
    expect(html).toContain("คำขอความเป็นส่วนตัว (ผู้ดูแลระบบ)");
    expect(html).toContain('href="/admin/privacy-requests"');
    expect(html).toContain("จัดการคำขอในฐานะผู้ดูแลระบบ");
  });
});
