import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

test.describe("UI slice 3 auth preview", () => {
  test("login form toggles passphrase visibility and shows preview notice", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/preview/auth/login");

    await expect(page.getByRole("heading", { level: 1, name: "เข้าสู่ระบบ" })).toBeVisible();
    await page.getByLabel("ชื่อเข้าใช้").fill("owner");
    const passphrase = page.getByLabel("รหัสผ่าน", { exact: true });
    await expect(passphrase).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "แสดงรหัสผ่าน" }).click();
    await expect(passphrase).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "ซ่อนรหัสผ่าน" }).click();
    await expect(passphrase).toHaveAttribute("type", "password");
    await page.getByLabel("จำอุปกรณ์นี้").check();
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริง" }),
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("auth pages have no horizontal overflow at required viewports", async ({ page }) => {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/preview/auth/login");
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);
    }
  });

  test("invite details link to redeem and redeem/recovery forms show preview notices", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/preview/auth/invite/details");
    await expect(page.getByRole("heading", { name: "คำเชิญสำหรับคุณ" })).toBeVisible();
    await expect(page.getByText("ครอบครัวตัวอย่าง")).toBeVisible();
    await expect(page.getByText("หลานสมหวัง")).toBeVisible();
    await expect(page.getByText("สมาชิกครอบครัว (ผู้ชม)")).toBeVisible();
    await page.getByRole("link", { name: "ตอบรับคำเชิญ" }).click();
    await page.waitForURL("**/preview/auth/invite/redeem");
    await page.getByRole("button", { name: "ตอบรับคำเชิญ" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริง" }),
    ).toBeVisible();

    await page.goto("/preview/auth/recovery");
    await page.getByLabel("ลิงก์กู้คืนบัญชี").fill("https://example.invalid/recovery");
    await page.getByLabel("รหัสกู้คืน").fill("1234567890");
    await page.getByRole("button", { name: "ตั้งรหัสผ่านใหม่" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริง" }),
    ).toBeVisible();
  });

  test("auth loading, error, invalid, and form routes render without axe violations", async ({
    page,
  }) => {
    const states = [
      { path: "/preview/auth/login/loading", text: "กำลังตรวจสอบข้อมูลเข้าสู่ระบบ..." },
      { path: "/preview/auth/login/error", text: "ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง" },
      { path: "/preview/auth/invite", text: "ตรวจสอบคำเชิญ" },
      { path: "/preview/auth/invite/details", text: "คำเชิญสำหรับคุณ" },
      { path: "/preview/auth/invite/redeem", text: "ตอบรับคำเชิญและสร้างบัญชี" },
      { path: "/preview/auth/invite/invalid", text: "คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว" },
      { path: "/preview/auth/recovery", text: "กู้คืนบัญชี" },
      {
        path: "/preview/auth/recovery/invalid",
        text: "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว",
      },
    ];

    for (const state of states) {
      await page.goto(state.path);
      await expect(page.getByText(state.text, { exact: true }).first()).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(results.violations, state.path).toEqual([]);
    }
  });
});
