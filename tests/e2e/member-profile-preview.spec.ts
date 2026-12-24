import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

test.describe("UI slice 2 member profile preview", () => {
  test("profile detail, relatives, and Life Book render accessibly on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/preview/ui/members");
    await page.getByRole("link", { name: "ดูตัวอย่างโปรไฟล์" }).click();
    await page.waitForURL("**/preview/ui/members/profile");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("โปรไฟล์สมาชิกและ Life Book");
    await expect(page.getByRole("heading", { name: "ปู่สมชาย" })).toBeVisible();
    await expect(page.getByText("พ.ศ. 2480", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("พ.ศ. 2580", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("ต้นมะม่วงหลังบ้านและน้ำชาอุ่น ๆ")).toBeVisible();
    await expect(page.getByText("ย่าสมศรี").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "เช้าที่สวนหลังบ้าน" })).toBeVisible();
    await expect(page.getByText("12 เม.ย. 2508")).toBeVisible();
    await expect(page.getByText("26 ธ.ค. 2523")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("profile page has no horizontal overflow at required viewports", async ({ page }) => {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/preview/ui/members/profile");
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);
    }
  });

  test("profile loading, empty Life Book, and error routes render accessible states", async ({
    page,
  }) => {
    const states = [
      {
        path: "/preview/ui/members/profile/loading",
        stateLink: "กำลังโหลด",
        role: "status" as const,
        text: "กำลังโหลดโปรไฟล์สมาชิก",
      },
      {
        path: "/preview/ui/members/profile/empty-life-book",
        stateLink: "ยังไม่มีความทรงจำ",
        role: "paragraph" as const,
        text: "ยังไม่มีความทรงจำที่แท็กสมาชิกคนนี้",
      },
      {
        path: "/preview/ui/members/profile/error",
        stateLink: "โหลดไม่สำเร็จ",
        role: "paragraph" as const,
        text: "โหลด Life Book ไม่สำเร็จ",
      },
    ];

    for (const state of states) {
      await page.goto(state.path);
      if (state.role === "status") {
        await expect(
          page.getByRole("status").filter({ hasText: state.text }).first(),
        ).toBeVisible();
      } else {
        await expect(page.getByText(state.text, { exact: true })).toBeVisible();
      }
      await expect(
        page
          .getByRole("navigation", { name: "ตัวอย่างสถานะโปรไฟล์สมาชิก" })
          .getByRole("link", { name: state.stateLink }),
      ).toHaveAttribute("aria-current", "page");
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(results.violations, state.path).toEqual([]);
    }
  });
});
