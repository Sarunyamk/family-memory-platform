import { describe, expect, it } from "vitest";
import { resolveIssuedRecoveryCodes } from "./resolve-issued-recovery-codes";

const validCodes = Array.from({ length: 10 }, (_, index) =>
  String.fromCharCode(65 + index).repeat(22),
);
const base = {
  recoveryCodes: validCodes,
  count: 10,
  createdAt: "2027-01-01T03:00:00.000Z",
};

describe("resolveIssuedRecoveryCodes", () => {
  it("accepts a complete batch of ten distinct 22-character base64url codes", () => {
    expect(resolveIssuedRecoveryCodes(base)).toEqual({
      recoveryCodes: validCodes,
      count: 10,
      createdAt: "2027-01-01T03:00:00.000Z",
    });
  });

  it("rejects redacted K2 replays without plaintext codes", () => {
    expect(
      resolveIssuedRecoveryCodes({ count: 10, createdAt: "2027-01-01T03:00:00.000Z" }),
    ).toBeNull();
    expect(resolveIssuedRecoveryCodes(null)).toBeNull();
  });

  it("rejects malformed, duplicate, or incomplete code batches", () => {
    expect(
      resolveIssuedRecoveryCodes({ ...base, recoveryCodes: validCodes.slice(0, 9) }),
    ).toBeNull();
    expect(
      resolveIssuedRecoveryCodes({
        ...base,
        recoveryCodes: [...validCodes.slice(0, 9), validCodes[0] ?? ""],
      }),
    ).toBeNull();
    expect(
      resolveIssuedRecoveryCodes({
        ...base,
        recoveryCodes: [...validCodes.slice(0, 9), "short-code"],
      }),
    ).toBeNull();
    expect(
      resolveIssuedRecoveryCodes({
        ...base,
        recoveryCodes: [...validCodes.slice(0, 9), `${"A".repeat(21)}+`],
      }),
    ).toBeNull();
  });
});
