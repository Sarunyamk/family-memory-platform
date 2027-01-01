import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";

export function resolveFamilyExportErrorMessage(error: ApiErrorPayload): string {
  if (error.code === API_ERROR_CODES.reauthRequired) {
    return FAMILY_EXPORTS_CONTENT.reauthRequiredMessage;
  }
  if (error.code === API_ERROR_CODES.actionForbidden) {
    return FAMILY_EXPORTS_CONTENT.forbiddenMessage;
  }
  if (error.code === API_ERROR_CODES.exportAlreadyActive) {
    return FAMILY_EXPORTS_CONTENT.alreadyActiveMessage;
  }
  return formatApiErrorNotice(error);
}
