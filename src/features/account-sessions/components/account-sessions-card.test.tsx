import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AccountSessionView } from "../types";
import { AccountSessionItem } from "./account-session-item";
import { AccountSessionsCard } from "./account-sessions-card";

const currentSession: AccountSessionView = {
  id: "11111111-1111-4111-8111-111111111111",
  createdAt: "2026-12-31T01:00:00.000Z",
  expiresAt: "2026-12-31T13:00:00.000Z",
  lastUsedAt: "2026-12-31T02:30:00.000Z",
  rememberDevice: false,
  current: true,
};

const otherSession: AccountSessionView = {
  id: "22222222-2222-4222-8222-222222222222",
  createdAt: "2026-12-30T01:00:00.000Z",
  expiresAt: "2027-01-29T01:00:00.000Z",
  lastUsedAt: null,
  rememberDevice: true,
  current: false,
};

const noopRevoke = async () => ({
  ok: true as const,
  data: null,
  requestId: "test",
});

describe("AccountSessionsCard", () => {
  it("renders the heading, description, and loading status before the client fetch", () => {
    const html = renderToStaticMarkup(<AccountSessionsCard />);
    expect(html).toContain("เซสชันที่เข้าสู่ระบบ");
    expect(html).toContain("ออกจากเซสชันอื่นได้");
    expect(html).toContain("กำลังโหลดรายการเซสชัน...");
    expect(html).toContain('role="status"');
  });
});

describe("AccountSessionItem", () => {
  it("marks the current session and shows the current-session note instead of a revoke action", () => {
    const html = renderToStaticMarkup(
      <AccountSessionItem session={currentSession} onRevoke={noopRevoke} />,
    );
    expect(html).toContain("เซสชันปัจจุบัน");
    expect(html).toContain("อุปกรณ์นี้");
    expect(html).toContain("ไม่จำอุปกรณ์");
    expect(html).toContain("เข้าสู่ระบบเมื่อ");
    expect(html).toContain("ใช้งานล่าสุด");
    expect(html).toContain("หมดอายุ");
    expect(html).toContain("ปุ่มออกจากระบบในข้อมูลบัญชีด้านบน");
    expect(html).not.toContain("ออกจากเซสชันนี้");
  });

  it("offers a revoke trigger and confirm dialog copy for another remembered session", () => {
    const html = renderToStaticMarkup(
      <AccountSessionItem session={otherSession} onRevoke={noopRevoke} />,
    );
    expect(html).toContain("เซสชันอื่น");
    expect(html).toContain("จำอุปกรณ์");
    expect(html).toContain("ออกจากเซสชันนี้");
    expect(html).toContain("—");
    expect(html).not.toContain("เซสชันปัจจุบัน");
    expect(html).not.toContain("ปุ่มออกจากระบบในข้อมูลบัญชีด้านบน");
    expect(html).not.toContain('role="alertdialog"');
  });
});
