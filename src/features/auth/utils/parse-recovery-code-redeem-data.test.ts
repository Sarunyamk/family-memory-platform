import { describe, expect, it } from "vitest";
import { parseRecoveryCodeRedeemData } from "./parse-recovery-code-redeem-data";

const codes = Array.from(
  { length: 10 },
  (_, index) => `${String.fromCharCode(65 + index).repeat(21)}A`,
);
const valid = { recovered: true, recoveryCodes: codes, count: 10 };

describe("parseRecoveryCodeRedeemData", () => {
  it("accepts a complete ten-code recovery response", () => {
    expect(parseRecoveryCodeRedeemData(valid)).toEqual(valid);
  });

  it("rejects redacted, malformed, duplicate, or incomplete payloads", () => {
    expect(parseRecoveryCodeRedeemData(null)).toBeNull();
    expect(
      parseRecoveryCodeRedeemData({ recovered: false, recoveryCodes: codes, count: 10 }),
    ).toBeNull();
    expect(parseRecoveryCodeRedeemData({ recovered: true, count: 10 })).toBeNull();
    expect(
      parseRecoveryCodeRedeemData({ recovered: true, recoveryCodes: codes.slice(0, 9), count: 10 }),
    ).toBeNull();
    expect(
      parseRecoveryCodeRedeemData({
        recovered: true,
        recoveryCodes: [...codes.slice(0, 9), codes[0] ?? ""],
        count: 10,
      }),
    ).toBeNull();
    expect(
      parseRecoveryCodeRedeemData({
        recovered: true,
        recoveryCodes: [...codes.slice(0, 9), "short"],
        count: 10,
      }),
    ).toBeNull();
    expect(
      parseRecoveryCodeRedeemData({ recovered: true, recoveryCodes: codes, count: 9 }),
    ).toBeNull();
  });
});
