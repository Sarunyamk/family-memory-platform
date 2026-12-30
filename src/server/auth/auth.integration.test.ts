import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS, AUTH_SESSION_POLICY } from "@/domain/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import { createAuth, getAuth, resetAuthCacheForTests } from "./config";
import { handleAuthRequest } from "./handler";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const PREFIX = `itest-auth-${Date.now().toString(36)}`;
const USERNAME = `it_${Date.now().toString(36)}`;
const EMAIL = `${PREFIX}@local.invalid`;
const PASSPHRASE = "OurRootsAuthTest2026!";
const WRONG_PASSPHRASE = "WrongPassAuthTest2026!";

type JsonBody = Record<string, unknown> | null;

async function callAuth(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    origin?: string | null;
    cookie?: string;
    ip?: string;
    csrf?: boolean;
  } = {},
) {
  const headers = new Headers();
  if (options.body !== undefined) headers.set("content-type", "application/json");
  if (options.origin !== null) headers.set("origin", options.origin ?? BASE);
  if (options.cookie) headers.set("cookie", options.cookie);
  if (options.ip) headers.set("x-forwarded-for", options.ip);
  if (options.csrf !== false) applyTestCsrfHeaders(headers, options.method ?? "POST");

  const response = await handleAuthRequest(
    new Request(`${BASE}/api/auth${path}`, {
      method: options.method ?? "POST",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    }),
  );

  const text = await response.text();
  let json: JsonBody = null;
  try {
    json = text ? (JSON.parse(text) as JsonBody) : null;
  } catch {
    json = null;
  }
  return {
    status: response.status,
    json,
    setCookie: response.headers.get("set-cookie") ?? "",
    cookie: (response.headers.get("set-cookie") ?? "").split(";")[0] ?? "",
  };
}

async function rawCall(
  auth: ReturnType<typeof createAuth>,
  path: string,
  body: unknown,
  ip: string,
) {
  return auth.handler(
    new Request(`${BASE}/api/auth${path}`, {
      method: "POST",
      headers: {
        origin: BASE,
        "content-type": "application/json",
        "x-forwarded-for": ip,
        "user-agent": "vitest-integration",
      },
      body: JSON.stringify(body),
    }),
  );
}

describe.runIf(runDbTests)("auth foundation (integration)", () => {
  let prisma: PrismaClient;
  let userId = "";

  beforeAll(async () => {
    prisma = getPrisma();
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetAuthCacheForTests();

    const auth = getAuth();
    const created = await auth.api.signUpEmail({
      body: {
        name: "Auth Integration",
        email: EMAIL,
        username: USERNAME,
        password: PASSPHRASE,
      },
    });
    userId = created.user.id;

    // Start each policy test with a clean session set; the provisioning signup
    // created a session only so we can assert login behavior below.
    await prisma.session.deleteMany({ where: { userId } });
  });

  afterAll(async () => {
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "/sign-in/username" } } });
    await prisma.user.deleteMany({ where: { email: { startsWith: PREFIX } } });
    resetAuthCacheForTests();
    await prisma.$disconnect();
  });

  it("disables public sign-up and rejects untrusted origins on mutations", async () => {
    const blocked = await callAuth("/sign-up/email", {
      body: {
        name: "Blocked",
        email: `${PREFIX}-blocked@local.invalid`,
        username: `blocked_${Date.now().toString(36)}`,
        password: PASSPHRASE,
      },
    });
    expect(blocked.status).toBe(404);
    expect(blocked.json).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND", message: "ไม่พบรายการ" },
    });
    expect(typeof blocked.json?.["requestId"]).toBe("string");
    expect(await prisma.user.count({ where: { email: `${PREFIX}-blocked@local.invalid` } })).toBe(
      0,
    );

    const evil = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: PASSPHRASE },
      origin: "http://evil.example",
    });
    expect(evil.status).toBe(403);
    expect(evil.json).toMatchObject({
      ok: false,
      error: { code: "INVALID_ORIGIN", message: "Origin ไม่ถูกต้อง" },
    });
    expect(typeof evil.json?.["requestId"]).toBe("string");

    const missingOrigin = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: PASSPHRASE },
      origin: null,
    });
    expect(missingOrigin.status).toBe(403);

    const missingCsrf = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: PASSPHRASE },
      csrf: false,
    });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.json).toMatchObject({
      ok: false,
      error: { code: "INVALID_CSRF_TOKEN", message: "คำขอไม่ผ่านการตรวจสอบความปลอดภัย" },
    });
  });

  it("rejects Thai and too-short sign-in passwords with generic invalid credentials", async () => {
    const thai = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: "รหัสผ่านภาษาไทย2026" },
    });
    expect(thai.status).toBe(401);
    expect(thai.json).toMatchObject({
      ok: false,
      error: {
        code: "INVALID_CREDENTIALS",
        message: "ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง",
      },
    });

    const short = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: "Abc123!" },
    });
    expect(short.status).toBe(401);
    expect(short.json).toMatchObject({
      ok: false,
      error: { code: "INVALID_CREDENTIALS" },
    });
  });

  it("creates remembered session policy (30d absolute / 14d idle) and returns session", async () => {
    const login = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: PASSPHRASE, rememberMe: true },
    });
    expect(login.status).toBe(200);
    expect(login.cookie.startsWith("or_session=")).toBe(true);
    expect(login.setCookie).toMatch(/HttpOnly/i);
    expect(login.setCookie).toMatch(/SameSite=Lax/i);
    expect(login.setCookie).toMatch(/Path=\//i);

    const session = await prisma.session.findFirstOrThrow({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { policy: true },
    });
    expect(session.policy).not.toBeNull();
    expect(session.policy?.rememberDevice).toBe(true);
    expect(session.expiresAt.getTime()).toBe(session.policy?.absoluteExpiresAt.getTime());
    expect(session.policy?.absoluteExpiresAt.getTime()).toBe(
      session.createdAt.getTime() + AUTH_SESSION_POLICY.remembered.absoluteMs,
    );
    expect(session.policy?.idleExpiresAt.getTime()).toBe(
      session.createdAt.getTime() + AUTH_SESSION_POLICY.remembered.idleMs,
    );

    const me = await callAuth("/get-session", {
      method: "GET",
      origin: null,
      cookie: login.cookie,
    });
    expect(me.status).toBe(200);
    const bodySession = (me.json?.["session"] ?? null) as { userId?: string } | null;
    expect(bodySession?.userId).toBe(userId);
  });

  it("creates non-remembered session policy (12h absolute / 1h idle)", async () => {
    const login = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: PASSPHRASE, rememberMe: false },
    });
    expect(login.status).toBe(200);

    const session = await prisma.session.findFirstOrThrow({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { policy: true },
    });
    expect(session.policy?.rememberDevice).toBe(false);
    expect(session.expiresAt.getTime()).toBe(
      session.createdAt.getTime() + AUTH_SESSION_POLICY.nonRemembered.absoluteMs,
    );
    expect(session.policy?.idleExpiresAt.getTime()).toBe(
      session.createdAt.getTime() + AUTH_SESSION_POLICY.nonRemembered.idleMs,
    );
  });

  it("enforces idle expiry on incoming authenticated requests", async () => {
    const login = await callAuth("/sign-in/username", {
      body: { username: USERNAME, password: PASSPHRASE, rememberMe: false },
    });
    const session = await prisma.session.findFirstOrThrow({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { policy: true },
    });
    if (!session.policy) throw new Error("policy missing");

    await prisma.sessionPolicy.update({
      where: { sessionId: session.id },
      data: { idleExpiresAt: new Date(Date.now() - 1000) },
    });

    const me = await callAuth("/get-session", {
      method: "GET",
      origin: null,
      cookie: login.cookie,
    });
    expect(me.status).toBe(200);
    expect((me.json?.["session"] ?? null) as unknown).toBeNull();
    expect(await prisma.session.count({ where: { id: session.id } })).toBe(0);
  });

  it("uses shared database rate-limit storage across instances", async () => {
    const authA = createAuth(prisma);
    const authB = createAuth(prisma);
    const ip = "203.0.113.250";
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "/sign-in/username" } } });

    const wrongStatuses: number[] = [];
    for (let i = 0; i < AUTH_RATE_LIMITS.loginUsername.max; i++) {
      const response = await rawCall(
        authA,
        "/sign-in/username",
        { username: USERNAME, password: WRONG_PASSPHRASE },
        ip,
      );
      wrongStatuses.push(response.status);
    }
    expect(wrongStatuses).toEqual([401, 401, 401, 401, 401]);

    const rows = await prisma.rateLimit.findMany({
      where: { key: { contains: "/sign-in/username" } },
    });
    expect(rows.some((row) => row.count >= AUTH_RATE_LIMITS.loginUsername.max)).toBe(true);

    const sixth = await rawCall(
      authB,
      "/sign-in/username",
      { username: USERNAME, password: PASSPHRASE },
      ip,
    );
    expect(sixth.status).toBe(429);
  });
});
