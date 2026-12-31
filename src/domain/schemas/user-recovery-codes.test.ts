import { describe, expect, it } from "vitest";
import { redeemUserRecoveryCodeInputSchema } from "./user-recovery-codes";

const valid = {
  username: "  Somchai_1  ",
  code: "  AbCdEfGhIjKlMnOp1234-_  ",
  newPassphrase: "OurRootsRecovered2026!",
};

describe("redeemUserRecoveryCodeInputSchema", () => {
  it("accepts valid input and trims username and code only", () => {
    const parsed = redeemUserRecoveryCodeInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe("Somchai_1");
      expect(parsed.data.code).toBe("AbCdEfGhIjKlMnOp1234-_");
      expect(parsed.data.newPassphrase).toBe(valid.newPassphrase);
    }
  });

  it("rejects malformed usernames, recovery codes, extra fields, and oversized passphrases", () => {
    expect(redeemUserRecoveryCodeInputSchema.safeParse({ ...valid, username: "ก" }).success).toBe(
      false,
    );
    expect(redeemUserRecoveryCodeInputSchema.safeParse({ ...valid, username: "ab" }).success).toBe(
      false,
    );
    expect(redeemUserRecoveryCodeInputSchema.safeParse({ ...valid, code: "short" }).success).toBe(
      false,
    );
    expect(
      redeemUserRecoveryCodeInputSchema.safeParse({ ...valid, code: "has space inside" }).success,
    ).toBe(false);
    expect(redeemUserRecoveryCodeInputSchema.safeParse({ ...valid, extra: true }).success).toBe(
      false,
    );
    expect(
      redeemUserRecoveryCodeInputSchema.safeParse({
        ...valid,
        newPassphrase: "a".repeat(1025),
      }).success,
    ).toBe(false);
  });
});
