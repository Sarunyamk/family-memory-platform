import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const TOKEN = "AbCdEfGhIjKlMnOp1234";
const PASSPHRASE = "OurRootsTest2026!";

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

test.describe("real auth feature", () => {
  test("login validates, toggles passphrase, sends remember device, and shows generic failure", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let loginBody: Record<string, unknown> | null = null;
    await page.route("**/api/auth/sign-in/username", async (route) => {
      loginBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          ok: false,
          error: { code: "INVALID_CREDENTIALS", message: "ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง" },
          requestId: "req-login-fail",
        }),
      });
    });

    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: "เข้าสู่ระบบ" })).toBeVisible();

    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await expect(page.getByText("กรุณากรอกชื่อเข้าใช้")).toBeVisible();
    await expect(page.getByText("กรุณากรอกรหัสผ่าน")).toBeVisible();

    await page.getByLabel("ชื่อเข้าใช้").fill("owner");
    const passphrase = page.getByLabel("รหัสผ่าน", { exact: true });
    await passphrase.fill("รหัสผ่านภาษาไทย2026");
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await expect(
      page.getByText("รหัสผ่านต้องใช้ภาษาอังกฤษเท่านั้น (A–Z, a–z, 0–9 และสัญลักษณ์)"),
    ).toBeVisible();
    expect(loginBody).toBeNull();

    await expect(passphrase).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "แสดงรหัสผ่าน" }).click();
    await expect(passphrase).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "ซ่อนรหัสผ่าน" }).click();
    await expect(passphrase).toHaveAttribute("type", "password");
    await passphrase.fill(PASSPHRASE);

    const remember = page.getByLabel("จำอุปกรณ์นี้");
    await expect(remember).not.toBeChecked();
    await remember.check();
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง" }),
    ).toBeVisible();
    expect(loginBody).toEqual({
      username: "owner",
      password: PASSPHRASE,
      rememberMe: true,
    });

    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);
  });

  test("login success redirects to a safe next path and rejects off-site next", async ({
    page,
  }) => {
    await page.route("**/api/auth/sign-in/username", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ redirect: false, token: "test-session" }),
      });
    });

    await page.goto(`/login?next=${encodeURIComponent(`/invite?token=${TOKEN}`)}`);
    await page.getByLabel("ชื่อเข้าใช้").fill("owner");
    await page.getByLabel("รหัสผ่าน", { exact: true }).fill(PASSPHRASE);
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await page.waitForURL(
      (url) => url.pathname === "/invite" && url.searchParams.get("token") === TOKEN,
    );
    await expect(page.getByRole("heading", { level: 1, name: "ตรวจสอบคำเชิญ" })).toBeVisible();

    await page.goto(`/login?next=${encodeURIComponent("https://evil.example/phish")}`);
    await page.getByLabel("ชื่อเข้าใช้").fill("owner");
    await page.getByLabel("รหัสผ่าน", { exact: true }).fill(PASSPHRASE);
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await page.waitForURL((url) => url.origin === "http://127.0.0.1:3000" && url.pathname === "/");
    await expect(
      page.getByRole("heading", { level: 1, name: "พื้นที่ความทรงจำของครอบครัว" }),
    ).toBeVisible();
  });

  test("invite link opens prefilled, inspects, validates new passphrase, and accepts", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const inspectBodies: Record<string, unknown>[] = [];
    const redeemBodies: Record<string, unknown>[] = [];
    let redeemAttempt = 0;

    await page.route("**/api/auth/invitations/inspect", async (route) => {
      inspectBodies.push(route.request().postDataJSON() as Record<string, unknown>);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          data: {
            invitationId: "inv-1",
            familyName: "ครอบครัวทดสอบ",
            memberNickname: "หลานสมหวัง",
            roleLabelsToGrant: ["ผู้ชม"],
            accountMode: "new",
          },
          requestId: "req-inspect",
        }),
      });
    });

    await page.route("**/api/auth/invitations/redeem", async (route) => {
      redeemBodies.push(route.request().postDataJSON() as Record<string, unknown>);
      redeemAttempt += 1;
      if (redeemAttempt === 1) {
        await route.fulfill({
          status: 422,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            error: {
              code: "VALIDATION_FAILED",
              message: "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง",
              fieldErrors: [{ field: "newPassphrase", code: "TOO_COMMON" }],
            },
            requestId: "req-redeem-422",
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          data: {
            invitationId: "inv-1",
            familyId: "fam-1",
            familyName: "ครอบครัวทดสอบ",
            userId: "user-1",
            roles: ["family_viewer"],
            status: "accepted",
            accountMode: "new",
            familyAuthorizationRevision: 2,
          },
          requestId: "req-redeem-ok",
        }),
      });
    });

    await page.goto(`/invite?token=${TOKEN}`);
    await expect(page.getByRole("heading", { level: 1, name: "ตรวจสอบคำเชิญ" })).toBeVisible();
    await expect(page.getByText("ได้รับลิงก์คำเชิญแล้ว")).toBeVisible();
    await expect(page.getByLabel("ลิงก์คำเชิญ")).toHaveCount(0);

    await page.getByLabel("รหัสเปิดใช้งาน").fill("123456");
    await page.getByRole("button", { name: "ตรวจสอบคำเชิญ" }).click();

    await expect(page.getByRole("heading", { name: "คำเชิญสำหรับคุณ" })).toBeVisible();
    await expect(page.getByText("ครอบครัวทดสอบ")).toBeVisible();
    await expect(page.getByText("หลานสมหวัง")).toBeVisible();
    await expect(page.getByText("ผู้ชม", { exact: true })).toBeVisible();
    expect(inspectBodies).toEqual([{ token: TOKEN, activationCode: "123456" }]);

    await page.getByLabel("ตั้งรหัสผ่านใหม่").fill("Abc123!");
    await page.getByLabel("ยืนยันรหัสผ่านใหม่").fill("Abc123!");
    await page.getByRole("button", { name: "ตอบรับคำเชิญ" }).click();
    await expect(page.getByText("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร")).toBeVisible();
    expect(redeemBodies).toHaveLength(0);

    await page.getByLabel("ตั้งรหัสผ่านใหม่").fill("รหัสผ่านภาษาไทย2026");
    await page.getByLabel("ยืนยันรหัสผ่านใหม่").fill("รหัสผ่านภาษาไทย2026");
    await page.getByRole("button", { name: "ตอบรับคำเชิญ" }).click();
    await expect(
      page.getByText("รหัสผ่านต้องใช้ภาษาอังกฤษเท่านั้น (A–Z, a–z, 0–9 และสัญลักษณ์)"),
    ).toBeVisible();
    expect(redeemBodies).toHaveLength(0);

    await page.getByLabel("ตั้งรหัสผ่านใหม่").fill(PASSPHRASE);
    await page.getByLabel("ยืนยันรหัสผ่านใหม่").fill(PASSPHRASE);
    await page.getByRole("button", { name: "ตอบรับคำเชิญ" }).click();
    await expect(page.getByText("รหัสผ่านนี้ง่ายหรือถูกใช้บ่อยเกินไป กรุณาเลือกรหัสผ่านอื่น")).toBeVisible();

    await page.getByRole("button", { name: "ตอบรับคำเชิญ" }).click();
    await expect(page.getByRole("heading", { name: "ตอบรับคำเชิญแล้ว" })).toBeVisible();
    await expect(page.getByText("ระบบสร้างบัญชีและเข้าสู่ระบบให้แล้วบนอุปกรณ์นี้")).toBeVisible();
    await expect(page.getByRole("link", { name: "เข้าสู่หน้าหลัก" })).toHaveAttribute("href", "/");
    expect(redeemBodies).toEqual([
      {
        token: TOKEN,
        activationCode: "123456",
        accept: true,
        newPassphrase: PASSPHRASE,
      },
      {
        token: TOKEN,
        activationCode: "123456",
        accept: true,
        newPassphrase: PASSPHRASE,
      },
    ]);

    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);
  });

  test("invite supports manual link entry, existing accounts, and decline", async ({ page }) => {
    let inspectBody: Record<string, unknown> | null = null;
    let redeemBody: Record<string, unknown> | null = null;
    let mode: "existing" | "new" = "existing";

    await page.route("**/api/auth/invitations/inspect", async (route) => {
      inspectBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          data:
            mode === "existing"
              ? {
                  invitationId: "inv-existing",
                  familyName: "ครอบครัวเดิม",
                  memberNickname: null,
                  roleLabelsToGrant: ["ผู้แก้ไข"],
                  accountMode: "existing",
                }
              : {
                  invitationId: "inv-decline",
                  familyName: "ครอบครัวใหม่",
                  memberNickname: "น้องใหม่",
                  roleLabelsToGrant: ["ผู้ชม"],
                  accountMode: "new",
                },
          requestId: "req-inspect",
        }),
      });
    });

    await page.route("**/api/auth/invitations/redeem", async (route) => {
      redeemBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          data: {
            invitationId: "inv-decline",
            familyId: "fam-2",
            familyName: "ครอบครัวใหม่",
            userId: "user-2",
            status: "declined",
            accountMode: "new",
          },
          requestId: "req-decline",
        }),
      });
    });

    await page.goto("/invite");
    await page.getByLabel("ลิงก์คำเชิญ").fill("not-a-link");
    await page.getByLabel("รหัสเปิดใช้งาน").fill("123456");
    await page.getByRole("button", { name: "ตรวจสอบคำเชิญ" }).click();
    await expect(page.getByText("ลิงก์คำเชิญไม่ถูกต้อง กรุณาตรวจสอบลิงก์ที่ได้รับ")).toBeVisible();
    expect(inspectBody).toBeNull();

    await page.getByLabel("ลิงก์คำเชิญ").fill(`http://localhost:3000/invite?token=${TOKEN}`);
    await page.getByRole("button", { name: "ตรวจสอบคำเชิญ" }).click();
    await expect(page.getByRole("heading", { name: "คำเชิญสำหรับคุณ" })).toBeVisible();
    await expect(page.getByText("ไม่ได้ผูกโปรไฟล์สมาชิก")).toBeVisible();
    await expect(page.getByRole("link", { name: "เข้าสู่ระบบก่อนตอบรับคำเชิญ" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent(`/invite?token=${TOKEN}`)}`,
    );
    expect(inspectBody).toEqual({ token: TOKEN, activationCode: "123456" });
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "ตรวจสอบคำเชิญอื่น" }).click();
    mode = "new";
    await page.getByLabel("ลิงก์คำเชิญ").fill(`/invite?token=${TOKEN}`);
    await page.getByLabel("รหัสเปิดใช้งาน").fill("654321");
    await page.getByRole("button", { name: "ตรวจสอบคำเชิญ" }).click();
    await expect(page.getByRole("heading", { name: "คำเชิญสำหรับคุณ" })).toBeVisible();
    await page.getByRole("button", { name: "ปฏิเสธคำเชิญ" }).click();
    await expect(page.getByRole("heading", { name: "ปฏิเสธคำเชิญแล้ว" })).toBeVisible();
    await expect(page.getByText("ระบบไม่ได้ให้สิทธิ์เข้าถึงข้อมูลของครอบครัวนี้")).toBeVisible();
    expect(redeemBody).toEqual({ token: TOKEN, activationCode: "654321", accept: false });
    await expectNoAxeViolations(page);
  });

  test("invalid invitation shows a generic error without family details", async ({ page }) => {
    await page.route("**/api/auth/invitations/inspect", async (route) => {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({
          ok: false,
          error: { code: "INVITE_INVALID", message: "คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว" },
          requestId: "req-invalid",
        }),
      });
    });

    await page.goto(`/invite?token=${TOKEN}`);
    await page.getByLabel("รหัสเปิดใช้งาน").fill("000000");
    await page.getByRole("button", { name: "ตรวจสอบคำเชิญ" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "คำเชิญสำหรับคุณ" })).toHaveCount(0);
    await expectNoAxeViolations(page);
  });

  test("home, recovery, and auth pages are accessible across required viewports", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "พื้นที่ความทรงจำของครอบครัว" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "เข้าสู่ระบบ" })).toHaveAttribute("href", "/login");
    await expect(page.getByRole("link", { name: "มีคำเชิญ? ตรวจสอบคำเชิญ" })).toHaveAttribute(
      "href",
      "/invite",
    );
    await expect(page.locator('a[href^="/preview/auth"]')).toHaveCount(0);
    await expectNoAxeViolations(page);

    await page.goto("/recovery");
    await expect(page.getByRole("heading", { level: 1, name: "กู้คืนบัญชี" })).toBeVisible();
    await expect(page.getByText("ลืมรหัสผ่าน? ขอความช่วยเหลือจากผู้ดูแล")).toBeVisible();
    await expect(page.getByText("ยังไม่เปิดให้ตั้งรหัสผ่านใหม่จากหน้านี้โดยตรง")).toBeVisible();
    await expectNoAxeViolations(page);

    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/login", "/invite", "/recovery"]) {
        await page.goto(path);
        await expectNoHorizontalOverflow(page);
      }
    }
  });
});
