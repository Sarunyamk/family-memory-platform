import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { RECOVERY_CODES_CONTENT } from "../constants/recovery-codes-content";
import type { RecoveryCodesErrorNotice } from "../types";

/** Maps issue/rotate failures to user-facing copy, with login-again guidance for stale sessions. */
export function resolveIssueRecoveryCodesError(error: ApiErrorPayload): RecoveryCodesErrorNotice {
  if (error.code === API_ERROR_CODES.reauthRequired) {
    return {
      kind: "reauth",
      title: RECOVERY_CODES_CONTENT.reauthErrorTitle,
      message: RECOVERY_CODES_CONTENT.reauthRequiredMessage,
    };
  }
  if (error.code === API_ERROR_CODES.unauthenticated) {
    return {
      kind: "unauthenticated",
      title: RECOVERY_CODES_CONTENT.sessionExpiredTitle,
      message: RECOVERY_CODES_CONTENT.sessionExpiredMessage,
    };
  }
  return {
    kind: "error",
    title: RECOVERY_CODES_CONTENT.issueErrorTitle,
    message: formatApiErrorNotice(error),
  };
}
