import { describe, expect, it } from "vitest";
import {
  createRecoverySecrets,
  hashRecoveryActivationCode,
  hashRecoveryToken,
  verifyRecoveryActivationCode,
} from "./recovery-secrets";

const SECRET = "recovery-test-secret-0123456789-abcdef";

describe("recovery secrets", () => {
  it("creates a URL-safe 32-byte token, 6-digit code, and hashes without plaintext", () => {
    const secrets = createRecoverySecrets(SECRET);
    expect(secrets.linkToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(secrets.activationCode).toMatch(/^\d{6}$/);
    expect(secrets.tokenHash).toBe(hashRecoveryToken(secrets.linkToken));
    expect(secrets.codeHash).toBe(
      hashRecoveryActivationCode(SECRET, secrets.recoveryId, secrets.activationCode),
    );
    expect(secrets.tokenHash).toHaveLength(64);
    expect(secrets.codeHash).toHaveLength(64);
    expect(secrets.tokenHash).not.toContain(secrets.linkToken);
    expect(secrets.codeHash).not.toContain(secrets.activationCode);
  });

  it("verifies only the matching recovery id, code, and secret", () => {
    const secrets = createRecoverySecrets(SECRET);
    expect(
      verifyRecoveryActivationCode(
        SECRET,
        secrets.recoveryId,
        secrets.activationCode,
        secrets.codeHash,
      ),
    ).toBe(true);
    expect(
      verifyRecoveryActivationCode(
        `${SECRET}-other`,
        secrets.recoveryId,
        secrets.activationCode,
        secrets.codeHash,
      ),
    ).toBe(false);
    expect(
      verifyRecoveryActivationCode(
        SECRET,
        "11111111-1111-4111-8111-111111111111",
        secrets.activationCode,
        secrets.codeHash,
      ),
    ).toBe(false);
    const wrongCode = secrets.activationCode === "000000" ? "111111" : "000000";
    expect(
      verifyRecoveryActivationCode(SECRET, secrets.recoveryId, wrongCode, secrets.codeHash),
    ).toBe(false);
    expect(
      verifyRecoveryActivationCode(SECRET, secrets.recoveryId, secrets.activationCode, "not-hex"),
    ).toBe(false);
  });

  it("generates unique secrets per call", () => {
    const first = createRecoverySecrets(SECRET);
    const second = createRecoverySecrets(SECRET);
    expect(first.recoveryId).not.toBe(second.recoveryId);
    expect(first.linkToken).not.toBe(second.linkToken);
    expect(first.tokenHash).not.toBe(second.tokenHash);
  });
});
