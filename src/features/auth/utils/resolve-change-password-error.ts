import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { CHANGE_PASSWORD_CONTENT } from "../constants/change-password-content";

export type ChangePasswordErrorResolution = {
  field: "currentPassphrase" | null;
  message: string;
};

/**
 * Maps change-password API errors to user-facing copy. Better Auth reports a
 * wrong current passphrase as a 400 (normalized to MALFORMED_REQUEST) without
 * echoing the raw auth body; 401 means the authoritative session is no longer
 * usable, so the copy asks the user to sign in again.
 */
export function resolveChangePasswordError(error: ApiErrorPayload): ChangePasswordErrorResolution {
  if (error.code === API_ERROR_CODES.malformedRequest) {
    return {
      field: "currentPassphrase",
      message: CHANGE_PASSWORD_CONTENT.errors.currentPassphraseIncorrect,
    };
  }
  if (
    error.code === API_ERROR_CODES.invalidCredentials ||
    error.code === API_ERROR_CODES.unauthenticated
  ) {
    return { field: null, message: CHANGE_PASSWORD_CONTENT.errors.sessionExpired };
  }
  return { field: null, message: formatApiErrorNotice(error) };
}
