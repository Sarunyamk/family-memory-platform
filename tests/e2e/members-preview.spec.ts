import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

test.describe("UI slice 1 members preview", () => {
  test("search, filters, no-results, and reset work accessibly on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/preview/ui/members");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("รายชื่อสมาชิกในครอบครัว");
    await expect(
      page.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link", { name: "ตระกูล" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("status").filter({ hasText: "พบ 5 จาก 5 คน" })).toBeVisible();

    const search = page.getByLabel("ค้นหาสมาชิก");
    await search.fill("สมชาย");
    await expect(page.getByRole("status").filter({ hasText: "พบ 1 จาก 5 คน" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "ปู่สมชาย" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "ย่าสมศรี" })).toHaveCount(0);

    await search.fill("ไม่มีชื่อนี้");
    await expect(page.getByText("ไม่พบสมาชิกที่ตรงกับเงื่อนไข")).toBeVisible();
    await page.getByRole("button", { name: "ล้างตัวกรอง" }).click();
    await expect(page.getByRole("status").filter({ hasText: "พบ 5 จาก 5 คน" })).toBeVisible();

    await page.getByRole("button", { name: "เสียชีวิต", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "พบ 1 จาก 5 คน" })).toBeVisible();
    await page.getByRole("button", { name: "ทุกสถานะ", exact: true }).click();
    await page.getByRole("button", { name: "รุ่น 2", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "พบ 2 จาก 5 คน" })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("member list has no horizontal overflow at required viewports", async ({ page }) => {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/preview/ui/members");
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);
    }
  });

  test("loading, empty, error, and no-permission routes render distinct accessible states", async ({
    page,
  }) => {
    const states = [
      {
        path: "/preview/ui/members/loading",
        stateLink: "กำลังโหลด",
        text: "กำลังโหลดรายชื่อสมาชิก",
        role: "status" as const,
      },
      {
        path: "/preview/ui/members/empty",
        stateLink: "ยังไม่มีข้อมูล",
        text: "ยังไม่มีสมาชิกในครอบครัว",
        role: "paragraph" as const,
      },
      {
        path: "/preview/ui/members/error",
        stateLink: "โหลดไม่สำเร็จ",
        text: "โหลดรายชื่อสมาชิกไม่สำเร็จ",
        role: "paragraph" as const,
      },
      {
        path: "/preview/ui/members/no-permission",
        stateLink: "ไม่มีสิทธิ์",
        text: "ไม่มีสิทธิ์เข้าถึงรายชื่อสมาชิก",
        role: "paragraph" as const,
      },
    ];

    for (const state of states) {
      await page.goto(state.path);
      if (state.role === "status") {
        await expect(page.getByRole("status").filter({ hasText: state.text })).toBeVisible();
      } else {
        await expect(page.getByText(state.text, { exact: true })).toBeVisible();
      }
      await expect(
        page
          .getByRole("navigation", { name: "ตัวอย่างสถานะรายชื่อสมาชิก" })
          .getByRole("link", { name: state.stateLink }),
      ).toHaveAttribute("aria-current", "page");
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(results.violations, state.path).toEqual([]);
    }
  });
});
