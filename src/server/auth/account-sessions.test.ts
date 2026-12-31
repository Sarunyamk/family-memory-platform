import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { ApiError } from "@/server/http/api-error";
import { listOwnAccountSessions, revokeOwnAccountSession } from "./account-sessions";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_A = "22222222-2222-4222-8222-222222222222";
const SESSION_B = "33333333-3333-4333-8333-333333333333";
const SESSION_C = "44444444-4444-4444-8444-444444444444";
const SESSION_D = "55555555-5555-4555-8555-555555555555";
const NOW = new Date("2026-12-31T10:00:00.000Z");

describe("listOwnAccountSessions", () => {
  it("maps only policy-active sessions with ISO timestamps and a current flag", async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: SESSION_A,
        createdAt: new Date("2026-12-31T08:00:00.000Z"),
        expiresAt: new Date("2026-12-31T20:00:00.000Z"),
        policy: {
          rememberDevice: false,
          absoluteExpiresAt: new Date("2026-12-31T20:00:00.000Z"),
          idleExpiresAt: new Date("2026-12-31T10:59:00.000Z"),
          lastActivityAt: new Date("2026-12-31T09:59:00.000Z"),
        },
      },
      {
        id: SESSION_B,
        createdAt: new Date("2026-12-30T08:00:00.000Z"),
        expiresAt: new Date("2027-01-29T08:00:00.000Z"),
        policy: {
          rememberDevice: true,
          absoluteExpiresAt: new Date("2027-01-29T08:00:00.000Z"),
          idleExpiresAt: new Date("2027-01-13T08:00:00.000Z"),
          lastActivityAt: new Date("2026-12-31T07:00:00.000Z"),
        },
      },
      // absolute expired
      {
        id: "66666666-6666-4666-8666-666666666666",
        createdAt: new Date("2026-12-30T10:00:00.000Z"),
        expiresAt: new Date("2026-12-31T09:59:00.000Z"),
        policy: {
          rememberDevice: false,
          absoluteExpiresAt: new Date("2026-12-31T09:59:00.000Z"),
          idleExpiresAt: new Date("2026-12-31T11:00:00.000Z"),
          lastActivityAt: new Date("2026-12-31T09:50:00.000Z"),
        },
      },
      // idle expired
      {
        id: "77777777-7777-4777-8777-777777777777",
        createdAt: new Date("2026-12-31T07:00:00.000Z"),
        expiresAt: new Date("2026-12-31T19:00:00.000Z"),
        policy: {
          rememberDevice: false,
          absoluteExpiresAt: new Date("2026-12-31T19:00:00.000Z"),
          idleExpiresAt: new Date("2026-12-31T09:59:00.000Z"),
          lastActivityAt: new Date("2026-12-31T08:59:00.000Z"),
        },
      },
      // policy missing, not expired
      {
        id: SESSION_C,
        createdAt: new Date("2026-12-31T06:00:00.000Z"),
        expiresAt: new Date("2026-12-31T18:00:00.000Z"),
        policy: null,
      },
      // policy missing, expired
      {
        id: SESSION_D,
        createdAt: new Date("2026-12-31T05:00:00.000Z"),
        expiresAt: new Date("2026-12-31T09:59:59.000Z"),
        policy: null,
      },
    ]);
    const db = { session: { findMany } } as unknown as PrismaClient;

    const data = await listOwnAccountSessions({
      db,
      userId: USER_ID,
      currentSessionId: SESSION_A,
      now: NOW,
    });

    expect(findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        policy: {
          select: {
            rememberDevice: true,
            absoluteExpiresAt: true,
            idleExpiresAt: true,
            lastActivityAt: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    expect(data.sessions).toEqual([
      {
        id: SESSION_A,
        createdAt: "2026-12-31T08:00:00.000Z",
        expiresAt: "2026-12-31T20:00:00.000Z",
        lastUsedAt: "2026-12-31T09:59:00.000Z",
        rememberDevice: false,
        current: true,
      },
      {
        id: SESSION_B,
        createdAt: "2026-12-30T08:00:00.000Z",
        expiresAt: "2027-01-29T08:00:00.000Z",
        lastUsedAt: "2026-12-31T07:00:00.000Z",
        rememberDevice: true,
        current: false,
      },
      {
        id: SESSION_C,
        createdAt: "2026-12-31T06:00:00.000Z",
        expiresAt: "2026-12-31T18:00:00.000Z",
        lastUsedAt: null,
        rememberDevice: false,
        current: false,
      },
    ]);
    expect(JSON.stringify(data)).not.toContain("token");
  });
});

describe("revokeOwnAccountSession", () => {
  it("rejects non-UUID ids with the generic 404 before touching the database", async () => {
    const deleteMany = vi.fn();
    const db = { session: { deleteMany } } as unknown as PrismaClient;
    await expect(
      revokeOwnAccountSession({ db, userId: USER_ID, sessionId: "not-a-uuid" }),
    ).rejects.toMatchObject({ status: 404, code: "NOT_FOUND_OR_NO_ACCESS" });
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it("returns 404 when the session is missing or belongs to another user", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 0 });
    const db = { session: { deleteMany } } as unknown as PrismaClient;
    const error = await revokeOwnAccountSession({
      db,
      userId: USER_ID,
      sessionId: SESSION_A,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: "NOT_FOUND_OR_NO_ACCESS" });
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: SESSION_A, userId: USER_ID },
    });
  });

  it("deletes only the caller's matching session", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const db = { session: { deleteMany } } as unknown as PrismaClient;
    await expect(
      revokeOwnAccountSession({ db, userId: USER_ID, sessionId: SESSION_A }),
    ).resolves.toEqual({ sessionId: SESSION_A });
    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: SESSION_A, userId: USER_ID },
    });
  });
});
