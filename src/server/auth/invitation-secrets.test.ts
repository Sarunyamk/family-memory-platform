import { describe, expect, it } from "vitest";
import {
  createInvitationSecrets,
  hashInvitationActivationCode,
  hashInvitationToken,
  verifyInvitationActivationCode,
} from "./invitation-secrets";

const SECRET = "unit-test-secret-0123456789-abcdef";
const OTHER_SECRET = "unit-test-secret-0123456789-fedcba";

describe("invitation secrets", () => {
  it("generates a URL-safe link token and 6-digit activation code", () => {
    const secrets = createInvitationSecrets(SECRET);
    expect(secrets.invitationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(secrets.linkToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(secrets.activationCode).toMatch(/^\d{6}$/);
    expect(secrets.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(secrets.activationCodeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(secrets.tokenHash).not.toContain(secrets.linkToken);
    expect(secrets.activationCodeHash).not.toContain(secrets.activationCode);
  });

  it("hashes tokens deterministically and activation codes with invitation + secret binding", () => {
    const secrets = createInvitationSecrets(SECRET);
    expect(hashInvitationToken(secrets.linkToken)).toBe(secrets.tokenHash);
    expect(hashInvitationActivationCode(SECRET, secrets.invitationId, secrets.activationCode)).toBe(
      secrets.activationCodeHash,
    );
    expect(
      hashInvitationActivationCode(OTHER_SECRET, secrets.invitationId, secrets.activationCode),
    ).not.toBe(secrets.activationCodeHash);
    expect(
      hashInvitationActivationCode(SECRET, "other-invitation-id", secrets.activationCode),
    ).not.toBe(secrets.activationCodeHash);
  });

  it("verifies only the matching secret and code", () => {
    const secrets = createInvitationSecrets(SECRET);
    expect(
      verifyInvitationActivationCode(
        SECRET,
        secrets.invitationId,
        secrets.activationCode,
        secrets.activationCodeHash,
      ),
    ).toBe(true);
    expect(
      verifyInvitationActivationCode(
        SECRET,
        secrets.invitationId,
        "000000" === secrets.activationCode ? "000001" : "000000",
        secrets.activationCodeHash,
      ),
    ).toBe(false);
    expect(
      verifyInvitationActivationCode(
        OTHER_SECRET,
        secrets.invitationId,
        secrets.activationCode,
        secrets.activationCodeHash,
      ),
    ).toBe(false);
    expect(
      verifyInvitationActivationCode(SECRET, secrets.invitationId, secrets.activationCode, "zz"),
    ).toBe(false);
  });

  it("produces distinct values across calls", () => {
    const first = createInvitationSecrets(SECRET);
    const second = createInvitationSecrets(SECRET);
    expect(first.invitationId).not.toBe(second.invitationId);
    expect(first.linkToken).not.toBe(second.linkToken);
    expect(first.tokenHash).not.toBe(second.tokenHash);
  });
});
