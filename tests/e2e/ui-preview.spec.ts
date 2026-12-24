import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("UI slice 0 preview", () => {
  test("mobile shell and primitives have no overflow or axe violations", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/preview/ui");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("ชิ้นส่วนพื้นฐาน");
    await expect(page.getByRole("navigation", { name: "เมนูหลัก" })).toBeVisible();
    await expect(page.getByRole("link", { name: "หน้าหลัก" }).last()).toHaveAttribute(
      "aria-current",
      "page",
    );

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test("required viewports have no horizontal overflow", async ({ page }) => {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/preview/ui");
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);
    }
  });

  test("desktop rail switches active state and passes axe", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/preview/ui?view=tree");

    const desktopNav = page.getByRole("navigation", { name: "เมนูหลัก (เดสก์ท็อป)" });
    await expect(desktopNav).toBeVisible();
    await expect(desktopNav.getByRole("link", { name: "ตระกูล" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(desktopNav.getByRole("link", { name: "หน้าหลัก" })).not.toHaveAttribute(
      "aria-current",
      "page",
    );

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
