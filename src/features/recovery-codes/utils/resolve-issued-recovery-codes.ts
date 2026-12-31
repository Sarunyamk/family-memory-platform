import { AUTH_POLICY } from "@/domain/constants/auth";
import type { IssuedRecoveryCodesData, IssuedRecoveryCodesResult } from "../types";

const RECOVERY_CODE_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/**
 * Accepts a complete plaintext batch only. K2 replays redact `recoveryCodes`;
 * missing, malformed, duplicate, or short batches must never be shown as issued.
 */
export function resolveIssuedRecoveryCodes(
  result: IssuedRecoveryCodesResult | null | undefined,
): IssuedRecoveryCodesData | null {
  if (!result) return null;
  const codes = result.recoveryCodes;
  if (!Array.isArray(codes) || codes.length !== AUTH_POLICY.recoveryCodeCount) return null;
  if (!codes.every((code) => typeof code === "string" && RECOVERY_CODE_PATTERN.test(code))) {
    return null;
  }
  if (new Set(codes).size !== codes.length) return null;
  return {
    recoveryCodes: [...codes],
    count: result.count,
    createdAt: result.createdAt,
  };
}
