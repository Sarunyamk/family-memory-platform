import { AUTH_POLICY } from "@/domain/constants/auth";
import type { RecoveryCodeRedeemData } from "../types";

const RECOVERY_CODE_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** Accepts only a complete recovered response with ten distinct 22-character codes. */
export function parseRecoveryCodeRedeemData(value: unknown): RecoveryCodeRedeemData | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.recovered !== true) return null;
  if (record.count !== AUTH_POLICY.recoveryCodeCount) return null;
  const codes = record.recoveryCodes;
  if (!Array.isArray(codes) || codes.length !== AUTH_POLICY.recoveryCodeCount) return null;
  if (!codes.every((code) => typeof code === "string" && RECOVERY_CODE_PATTERN.test(code))) {
    return null;
  }
  if (new Set(codes).size !== codes.length) return null;
  return {
    recovered: true,
    recoveryCodes: [...codes],
    count: AUTH_POLICY.recoveryCodeCount,
  };
}
