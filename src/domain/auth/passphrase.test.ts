import { describe, expect, it } from "vitest";
import { validatePassphrase, validatePassphraseFormat } from "./passphrase";

describe("validatePassphraseFormat", () => {
  it("accepts printable ASCII passphrases from 8 to 128 characters without trimming", () => {
    const min = "Abc123!x";
    expect(Array.from(min)).toHaveLength(8);
    expect(validatePassphraseFormat(min)).toEqual({ ok: true, normalized: min });

    const withSpaces = "  Abcdefgh  ";
    expect(validatePassphraseFormat(withSpaces)).toEqual({
      ok: true,
      normalized: withSpaces,
    });

    const max128 = "Abc123!x".repeat(16);
    expect(Array.from(max128)).toHaveLength(128);
    expect(validatePassphraseFormat(max128)).toEqual({ ok: true, normalized: max128 });
  });

  it("rejects Thai, non-ASCII Unicode, and control characters", () => {
    expect(validatePassphraseFormat("รหัสผ่านภาษาอังกฤษ").ok).toBe(false);
    expect(validatePassphraseFormat("รหัสผ่านภาษาอังกฤษ")).toEqual({
      ok: false,
      code: "NON_ASCII",
    });
    expect(validatePassphraseFormat("Abcdefgé")).toEqual({ ok: false, code: "NON_ASCII" });
    expect(validatePassphraseFormat("Abcdef😀gh")).toEqual({ ok: false, code: "NON_ASCII" });
    expect(validatePassphraseFormat("Abcdef\tgh")).toEqual({ ok: false, code: "NON_ASCII" });
  });

  it("rejects too short, too long, and empty values", () => {
    expect(validatePassphraseFormat("Abc123!")).toEqual({ ok: false, code: "TOO_SHORT" });
    expect(validatePassphraseFormat("       ")).toEqual({ ok: false, code: "TOO_SHORT" });
    expect(validatePassphraseFormat("Abc123!x".repeat(16) + "z")).toEqual({
      ok: false,
      code: "TOO_LONG",
    });
    expect(validatePassphraseFormat("")).toEqual({ ok: false, code: "REQUIRED" });
    expect(validatePassphraseFormat(undefined)).toEqual({ ok: false, code: "REQUIRED" });
    expect(validatePassphraseFormat(123)).toEqual({ ok: false, code: "REQUIRED" });
  });
});

describe("validatePassphrase", () => {
  it("accepts valid English passphrases and keeps spaces untouched", () => {
    expect(validatePassphrase("OurRoots2026!")).toEqual({
      ok: true,
      normalized: "OurRoots2026!",
    });
    expect(validatePassphrase("  Our Roots 2026!  ")).toEqual({
      ok: true,
      normalized: "  Our Roots 2026!  ",
    });
  });

  it("rejects Thai and other non-ASCII before blocklist checks", () => {
    expect(validatePassphrase("รหัสผ่านทดสอบภาษาไทย2026")).toEqual({
      ok: false,
      code: "NON_ASCII",
    });
  });

  it("rejects blocklisted and low-variety passphrases", () => {
    expect(validatePassphrase("password")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("Password")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("12345678")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("passwordpassword")).toEqual({
      ok: false,
      code: "TOO_COMMON",
    });
    expect(validatePassphrase("aaaaaaaa")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("abababab")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("        ")).toEqual({ ok: false, code: "TOO_COMMON" });
  });
});
