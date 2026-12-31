import { describe, expect, it } from "vitest";
import { parseStorageBytesInput } from "./parse-storage-bytes-input";

const messages = { required: "required", invalid: "invalid", tooLarge: "tooLarge" };

describe("parseStorageBytesInput", () => {
  it("parses decimal MB/GB values into integer bytes", () => {
    expect(parseStorageBytesInput("500", "MB", messages)).toEqual({
      ok: true,
      bytes: 500_000_000,
    });
    expect(parseStorageBytesInput(" 1.5 ", "GB", messages)).toEqual({
      ok: true,
      bytes: 1_500_000_000,
    });
    expect(parseStorageBytesInput("1.25", "MB", messages)).toEqual({
      ok: true,
      bytes: 1_250_000,
    });
    expect(parseStorageBytesInput("0", "MB", messages)).toEqual({ ok: true, bytes: 0 });
  });

  it("rejects empty, malformed, over-precision, negative, and too-large values", () => {
    expect(parseStorageBytesInput("  ", "MB", messages)).toEqual({
      ok: false,
      message: "required",
    });
    for (const raw of ["abc", "-1", "1.234", ".5", "1.", "1e3", "1,000"]) {
      expect(parseStorageBytesInput(raw, "MB", messages)).toEqual({
        ok: false,
        message: "invalid",
      });
    }
    expect(parseStorageBytesInput("999999999999999999", "GB", messages)).toEqual({
      ok: false,
      message: "tooLarge",
    });
  });
});
