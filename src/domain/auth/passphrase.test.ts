import { describe, expect, it } from "vitest";
import { validatePassphrase } from "./passphrase";

describe("validatePassphrase", () => {
  it("accepts 15–128 Unicode code points and preserves spaces without trimming", () => {
    const fifteen = "กขคงจฉชซฌญฎฏฐฑฒ";
    expect(Array.from(fifteen)).toHaveLength(15);
    expect(validatePassphrase(fifteen)).toEqual({ ok: true, normalized: fifteen });

    const withLeadingSpaces = `   ${"abcdefghijkl"}`;
    expect(validatePassphrase(withLeadingSpaces)).toEqual({
      ok: true,
      normalized: withLeadingSpaces,
    });

    const max128 = "กขคงจฉชซฌญ".repeat(13).slice(0, 128);
    expect(Array.from(max128)).toHaveLength(128);
    expect(validatePassphrase(max128)).toEqual({ ok: true, normalized: max128 });
  });

  it("rejects too short and too long values", () => {
    expect(validatePassphrase("กขคงจฉชซฌญฎฏฐฑ")).toEqual({ ok: false, code: "TOO_SHORT" });
    expect(validatePassphrase("   " + "abcdefghij")).toEqual({ ok: false, code: "TOO_SHORT" });
    expect(validatePassphrase("กขคงจฉชซฌญ".repeat(13).slice(0, 129))).toEqual({
      ok: false,
      code: "TOO_LONG",
    });
    expect(validatePassphrase("")).toEqual({ ok: false, code: "REQUIRED" });
    expect(validatePassphrase(undefined)).toEqual({ ok: false, code: "REQUIRED" });
    expect(validatePassphrase(123)).toEqual({ ok: false, code: "REQUIRED" });
  });

  it("normalizes to NFC before counting and returns the normalized value", () => {
    // Each unit is two code points before NFC and one after (é à ô ü î).
    const decomposed = ["e\u0301", "a\u0300", "o\u0302", "u\u0308", "i\u0302"].join("").repeat(3);
    expect(Array.from(decomposed)).toHaveLength(30);
    const result = validatePassphrase(decomposed);
    expect(result).toEqual({ ok: true, normalized: "éàôüî".repeat(3) });
    if (result.ok) expect(Array.from(result.normalized)).toHaveLength(15);

    const shortDecomposed =
      ["e\u0301", "a\u0300", "o\u0302", "u\u0308", "i\u0302"].join("").repeat(2) +
      ["e\u0301", "a\u0300", "o\u0302", "u\u0308"].join("");
    expect(Array.from(shortDecomposed)).toHaveLength(28);
    expect(validatePassphrase(shortDecomposed)).toEqual({ ok: false, code: "TOO_SHORT" });
  });

  it("counts astral code points as one each", () => {
    const symbols = ["😀", "🌱", "🏠", "📚"];
    const max128 = Array.from({ length: 128 }, (_, index) => symbols[index % 4]).join("");
    expect(Array.from(max128)).toHaveLength(128);
    expect(validatePassphrase(max128).ok).toBe(true);

    const tooLong129 = Array.from({ length: 129 }, (_, index) => symbols[index % 4]).join("");
    expect(validatePassphrase(tooLong129)).toEqual({ ok: false, code: "TOO_LONG" });
  });

  it("rejects blocklisted and low-variety passphrases", () => {
    expect(validatePassphrase("passwordpassword")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("PASSWORDpassword")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("aaaaaaaaaaaaaaa")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("abababababababab")).toEqual({ ok: false, code: "TOO_COMMON" });
    expect(validatePassphrase("a".repeat(129))).toEqual({ ok: false, code: "TOO_LONG" });
  });
});
