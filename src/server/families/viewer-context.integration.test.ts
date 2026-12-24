import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { GET as getMeRoute } from "@/app/api/me/route";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { getViewerContext } from "./viewer-context";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const PREFIX = `itest-me-${Date.now().toString(36)}`;

describe.runIf(runDbTests)("viewer context and GET /api/me (integration)", () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    resetAuthCacheForTests();
    prisma = getPrisma();
  });

  afterAll(async () => {
    await prisma.family.deleteMany({ where: { name: { startsWith: PREFIX } } });
    await prisma.user.deleteMany({ where: { username: { startsWith: PREFIX } } });
    await prisma.$disconnect();
  });

  it("returns only active memberships and their roles/capabilities", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Viewer Context",
        email: `${PREFIX}@local.invalid`,
        username: `${PREFIX}_user`,
      },
    });
    const joined = await prisma.family.create({ data: { name: `${PREFIX} Joined` } });
    await prisma.family.create({ data: { name: `${PREFIX} Not Joined` } });
    await prisma.membership.create({
      data: { familyId: joined.id, userId: user.id, roles: ["family_editor"] },
    });

    const viewer = await getViewerContext({ db: prisma, actor: user });
    expect(viewer.user).toEqual({
      id: user.id,
      username: `${PREFIX}_user`,
      platformRole: null,
    });
    expect(viewer.families).toEqual([
      {
        id: joined.id,
        name: `${PREFIX} Joined`,
        timezone: "Asia/Bangkok",
        roles: ["family_editor"],
        capabilities: ["graph.manage"],
      },
    ]);
  }, 90_000);

  it("rejects unauthenticated GET /api/me with the frozen error envelope", async () => {
    const response = await getMeRoute(new Request(`${BASE}/api/me`));
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
