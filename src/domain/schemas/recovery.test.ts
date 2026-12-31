import { describe, expect, it } from "vitest";
import { recoveryRedeemInputSchema } from "./recovery";

describe("recoveryRedeemInputSchema", () => {
  const valid = {
    token: "a".repeat(43),
    code: "123456",
    newPassphrase: "OurRootsRecovered2026!",
  };

  it("accepts a valid token, 6-digit code, and passphrase", () => {
    expect(recoveryRedeemInputSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects malformed tokens, codes, extra fields, and oversized passphrases", () => {
    expect(recoveryRedeemInputSchema.safeParse({ ...valid, token: "short token" }).success).toBe(
      false,
    );
    expect(recoveryRedeemInputSchema.safeParse({ ...valid, code: "12345" }).success).toBe(false);
    expect(recoveryRedeemInputSchema.safeParse({ ...valid, code: "abcdef" }).success).toBe(false);
    expect(recoveryRedeemInputSchema.safeParse({ ...valid, extra: true }).success).toBe(false);
    expect(
      recoveryRedeemInputSchema.safeParse({ ...valid, newPassphrase: "a".repeat(1025) }).success,
    ).toBe(false);
    expect(
      recoveryRedeemInputSchema.safeParse({ token: valid.token, code: valid.code }).success,
    ).toBe(false);
  });
});
