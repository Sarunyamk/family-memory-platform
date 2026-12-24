import { AUTH_POLICY } from "@/domain/constants/auth";
import { PASSPHRASE_BLOCKLIST } from "@/domain/constants/passphrase-blocklist";

export type PassphraseFormatFailureCode = "REQUIRED" | "NON_ASCII" | "TOO_SHORT" | "TOO_LONG";
export type PassphraseFailureCode = PassphraseFormatFailureCode | "TOO_COMMON";

export type PassphraseFormatValidation =
  { ok: true; normalized: string } | { ok: false; code: PassphraseFormatFailureCode };

export type PassphraseValidation =
  { ok: true; normalized: string } | { ok: false; code: PassphraseFailureCode };

// Printable ASCII only (space through ~): English letters, digits, symbols.
const PRINTABLE_ASCII_PATTERN = /^[\x20-\x7E]+$/;
const MIN_UNIQUE_CODE_POINTS = 4;

/**
 * Validates the shape of a passphrase without the blocklist: printable ASCII
 * (English) only, 8–128 characters, never trimmed.
 */
export function validatePassphraseFormat(value: unknown): PassphraseFormatValidation {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: false, code: "REQUIRED" };
  }

  const normalized = value.normalize("NFC");
  if (!PRINTABLE_ASCII_PATTERN.test(normalized)) {
    return { ok: false, code: "NON_ASCII" };
  }

  const codePoints = Array.from(normalized);
  if (codePoints.length < AUTH_POLICY.passphraseMinLength) {
    return { ok: false, code: "TOO_SHORT" };
  }
  if (codePoints.length > AUTH_POLICY.passphraseMaxLength) {
    return { ok: false, code: "TOO_LONG" };
  }

  return { ok: true, normalized };
}

/**
 * Validates a new passphrase: English printable ASCII only, 8–128 characters,
 * no trimming, plus the in-system blocklist and minimum variety checks.
 */
export function validatePassphrase(value: unknown): PassphraseValidation {
  const format = validatePassphraseFormat(value);
  if (!format.ok) return format;

  const codePoints = Array.from(format.normalized);
  const lowered = format.normalized.toLowerCase();
  if (PASSPHRASE_BLOCKLIST.has(lowered) || new Set(codePoints).size < MIN_UNIQUE_CODE_POINTS) {
    return { ok: false, code: "TOO_COMMON" };
  }

  return format;
}
