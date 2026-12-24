import { describe, expect, it } from "vitest";
import { redactAuditChangeSummary } from "./redact-audit-summary";

describe("audit changeSummary redaction", () => {
  it("removes secret-bearing keys recursively while keeping safe metadata", () => {
    expect(
      redactAuditChangeSummary({
        capability: "board.manage_all",
        passphrase: "secret",
        password: "secret",
        linkToken: "token",
        tokenHash: "hash",
        activationCode: "123456",
        nested: {
          recoveryCode: "code",
          signedUrl: "https://signed.example/?sig=1",
          roles: ["family_editor"],
          authorizationRevisionAfter: 4,
          deeper: { sessionId: "sid", expiresAt: "2026-12-24T00:00:00.000Z" },
        },
        list: [{ token: "drop", keep: true }],
      }),
    ).toEqual({
      capability: "board.manage_all",
      nested: {
        roles: ["family_editor"],
        authorizationRevisionAfter: 4,
        deeper: { expiresAt: "2026-12-24T00:00:00.000Z" },
      },
      list: [{ keep: true }],
    });
  });

  it("passes through null/undefined and truncates deep structures", () => {
    expect(redactAuditChangeSummary(null)).toBeNull();
    expect(redactAuditChangeSummary(undefined)).toBeUndefined();
    const deep = { a: { a: { a: { a: { a: { a: { a: { a: { a: { a: 1 } } } } } } } } } };
    expect(JSON.stringify(redactAuditChangeSummary(deep))).toContain("[TRUNCATED]");
  });
});
