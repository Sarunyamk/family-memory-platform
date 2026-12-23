import { expect, test } from "@playwright/test";

test("home page and health API respond", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Our Roots/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("พื้นที่ความทรงจำของครอบครัว");

  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    ok: true,
    service: "family-memory-platform",
  });
});
