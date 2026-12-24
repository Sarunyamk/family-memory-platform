import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

test.describe("real family pages access", () => {
  test("signed-out visitors are redirected to login with a safe return path", async ({ page }) => {
    const familyId = "22222222-2222-4222-8222-222222222222";
    const memberId = "11111111-1111-4111-8111-111111111111";
    const paths = [
      "/account",
      `/families/${familyId}/members`,
      `/families/${familyId}/members/${memberId}`,
      `/families/${familyId}/tree`,
    ];

    for (const path of paths) {
      await page.goto(path);
      await expect(page).toHaveURL(
        (url) => url.pathname === "/login" && url.searchParams.get("next") === path,
      );
      await expect(page.getByRole("heading", { level: 1, name: "เข้าสู่ระบบ" })).toBeVisible();
    }
  });

  test("public home stays accessible and no preview links remain", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "พื้นที่ความทรงจำของครอบครัว" }),
    ).toBeVisible();
    await expect(page.locator('a[href^="/preview"]')).toHaveCount(0);

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
});
