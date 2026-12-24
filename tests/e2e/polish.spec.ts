import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasOverflow).toBe(false);
}

async function waitForPageTransition(page: Page): Promise<void> {
  await expect(page.locator("[data-page-transition]").first()).toHaveCSS("opacity", "1");
}

test.describe("public polish surfaces", () => {
  test("home shows the branching brand logo and story reveal; login doorway respects reduced motion", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "พื้นที่ความทรงจำของครอบครัว" }),
    ).toBeVisible();
    await expect(page.locator("header svg")).toBeVisible();
    await page.locator("#home-story-heading").scrollIntoViewIfNeeded();
    await expect(page.locator('section[aria-labelledby="home-story-heading"] article')).toHaveCount(
      3,
    );
    await page.locator("#home-journey-heading").scrollIntoViewIfNeeded();
    await expect(page.locator(".home-journey-scene")).toHaveCount(4);
    await expect(page.locator(".journey-timeline__item")).toHaveCount(4);
    await expect(page.locator(".ambient-backdrop")).toHaveAttribute("data-ambient-paused", "false");
    await waitForPageTransition(page);
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);

    await page.goto("/login");
    await expect(page.locator(".login-door")).toBeVisible();
    await expect(page.getByText("ยินดีต้อนรับกลับบ้าน")).toBeVisible();
    await waitForPageTransition(page);
    await expectNoAxeViolations(page);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(page.locator(".login-door__leaf--left")).toHaveCSS("animation-name", "none");
    await expect(page.locator(".login-door__leaf--left")).toHaveCSS(
      "transform",
      /matrix3d\(0\.309/,
    );
    await page.goto("/");
    await expect(page.locator("header svg")).toBeVisible();
    await expect(page.locator(".ambient-blob--one")).toHaveCSS("animation-name", "none");
    await expectNoHorizontalOverflow(page);
  });

  test("home and login stay overflow-free at supported viewports", async ({ page }) => {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/", "/login"]) {
        await page.goto(path);
        await expectNoHorizontalOverflow(page);
      }
    }
  });
});
