import { AUTH_POLICY } from "@/domain/constants/auth";
import { PASSPHRASE_BLOCKLIST } from "@/domain/constants/passphrase-blocklist";

export type PassphraseFailureCode = "REQUIRED" | "TOO_SHORT" | "TOO_LONG" | "TOO_COMMON";

export type PassphraseValidation =
  { ok: true; normalized: string } | { ok: false; code: PassphraseFailureCode };

const MIN_UNIQUE_CODE_POINTS = 4;

/**
 * Validates a passphrase after NFC without trimming. Limits and counts are in
 * Unicode code points, matching the frozen passphrase policy.
 */
export function validatePassphrase(value: unknown): PassphraseValidation {
  if (typeof value !== "string" || value.length === 0) {
    return { ok: false, code: "REQUIRED" };
  }

  const normalized = value.normalize("NFC");
  const codePoints = Array.from(normalized);
  if (codePoints.length < AUTH_POLICY.passphraseMinLength) {
    return { ok: false, code: "TOO_SHORT" };
  }
  if (codePoints.length > AUTH_POLICY.passphraseMaxLength) {
    return { ok: false, code: "TOO_LONG" };
  }

  const lowered = normalized.toLowerCase();
  if (PASSPHRASE_BLOCKLIST.has(lowered) || new Set(codePoints).size < MIN_UNIQUE_CODE_POINTS) {
    return { ok: false, code: "TOO_COMMON" };
  }

  return { ok: true, normalized };
}
