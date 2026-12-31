import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedRecoveryCodesResult } from "../types";

/** Issues or rotates the signed-in user's 10 recovery codes (fresh session + K2 required). */
export function requestIssueOwnRecoveryCodes(
  idempotencyKey: string,
): ReturnType<typeof sendJsonEnvelope<IssuedRecoveryCodesResult>> {
  return sendJsonEnvelope<IssuedRecoveryCodesResult>({
    url: "/api/me/recovery-codes",
    method: "POST",
    idempotencyKey,
  });
}
