import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import {
  consumeRecoveryCode,
  generateRecoveryCodes,
  hashRecoveryCode,
  issueRecoveryCodes,
  revokeRecoveryCodes,
} from "./recovery-codes";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const EMAIL = `itest-recovery-${Date.now().toString(36)}@local.invalid`;

describe.runIf(runDbTests)("recovery codes (integration)", () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = getPrisma();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } });
    await prisma.$disconnect();
  });

  function codeAt(codes: string[], index: number): string {
    const code = codes[index];
    if (!code) throw new Error(`Missing recovery code at index ${index}`);
    return code;
  }

  it("stores hashes only, enforces single use, and revokes old batches", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Recovery Integration",
        email: EMAIL,
        username: `rec_${Date.now().toString(36)}`,
      },
    });

    const firstBatch = await issueRecoveryCodes(prisma, user.id);
    expect(firstBatch).toHaveLength(AUTH_POLICY.recoveryCodeCount);
    expect(firstBatch.every((code) => code.length >= 22)).toBe(true);
    const firstCode = codeAt(firstBatch, 0);
    const secondCode = codeAt(firstBatch, 1);

    const stored = await prisma.recoveryCode.findMany({ where: { userId: user.id } });
    expect(stored).toHaveLength(10);
    expect(stored.every((row) => row.codeHash.length === 64)).toBe(true);
    expect(JSON.stringify(stored)).not.toContain(firstCode);

    expect(await consumeRecoveryCode(prisma, user.id, firstCode)).toBe(true);
    expect(await consumeRecoveryCode(prisma, user.id, firstCode)).toBe(false);

    const secondBatch = await issueRecoveryCodes(prisma, user.id);
    expect(secondBatch).not.toEqual(firstBatch);
    await expect(consumeRecoveryCode(prisma, user.id, secondCode)).resolves.toBe(false);
    await expect(consumeRecoveryCode(prisma, user.id, codeAt(secondBatch, 0))).resolves.toBe(true);

    expect(await revokeRecoveryCodes(prisma, user.id)).toBe(10);
    await expect(consumeRecoveryCode(prisma, user.id, codeAt(secondBatch, 1))).resolves.toBe(false);
  });

  it("produces unique, hashable codes without storing plaintext", () => {
    const codes = generateRecoveryCodes();
    expect(new Set(codes).size).toBe(10);
    expect(hashRecoveryCode(codeAt(codes, 0))).toHaveLength(64);
    expect(hashRecoveryCode(randomUUID())).toHaveLength(64);
  });
});
