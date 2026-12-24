import type { PassphraseFailureCode } from "@/domain/auth/passphrase";
import { API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { PASSPHRASE_ERROR_MESSAGES } from "../constants/passphrase-error-messages";

export function resolvePassphraseErrorMessage(code: string | undefined): string | undefined {
  if (!code) return undefined;
  if (code in PASSPHRASE_ERROR_MESSAGES) {
    return PASSPHRASE_ERROR_MESSAGES[code as PassphraseFailureCode];
  }
  return API_ERROR_MESSAGES.validationFailed;
}
