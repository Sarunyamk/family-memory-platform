import { describe, expect, it } from "vitest";
import { parseQuotaCeilingInput } from "./parse-quota-ceiling-input";

const messages = { required: "required", invalid: "invalid" };

describe("parseQuotaCeilingInput", () => {
  it("parses non-negative integer ceilings", () => {
    expect(parseQuotaCeilingInput(" 0 ", messages)).toEqual({ ok: true, value: 0 });
    expect(parseQuotaCeilingInput("10", messages)).toEqual({ ok: true, value: 10 });
  });

  it("reports required and invalid inputs", () => {
    expect(parseQuotaCeilingInput("", messages)).toEqual({ ok: false, message: "required" });
    expect(parseQuotaCeilingInput("-1", messages)).toEqual({ ok: false, message: "invalid" });
    expect(parseQuotaCeilingInput("1.5", messages)).toEqual({ ok: false, message: "invalid" });
    expect(parseQuotaCeilingInput("2147483648", messages)).toEqual({
      ok: false,
      message: "invalid",
    });
  });
});
