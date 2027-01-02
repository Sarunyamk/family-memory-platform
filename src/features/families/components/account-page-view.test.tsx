import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ViewerContext } from "@/server/families/viewer-context";
import { AccountPageView } from "./account-page-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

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

  it("shows the family creation form when an active creation grant is available", () => {
    const withFamily: ViewerContext = {
      ...viewer,
      families: [
        {
          id: "22222222-2222-4222-8222-222222222222",
          name: "ครอบครัวทดสอบ",
          timezone: "Asia/Bangkok",
          roles: ["family_viewer"],
          capabilities: [],
        },
      ],
    };
    const withoutGrant = renderToStaticMarkup(
      <AccountPageView viewer={withFamily} displayName="สมชาย" />,
    );
    expect(withoutGrant).not.toContain("สร้างครอบครัวใหม่");
    const withGrant = renderToStaticMarkup(
      <AccountPageView viewer={withFamily} displayName="สมชาย" availableCreationGrants={1} />,
    );
    expect(withGrant).toContain("สร้างครอบครัวใหม่");
    expect(withGrant).toContain("คุณมีสิทธิ์สร้างครอบครัวเพิ่มได้อีก 1 ครั้ง");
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
    expect(html).toContain("ประวัติการใช้งานแพลตฟอร์ม");
    expect(html).toContain('href="/admin/audit"');
    expect(html).toContain("ดูประวัติการใช้งานทั้งหมด");
  });
});
