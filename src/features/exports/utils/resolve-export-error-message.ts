import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { EXPORTS_CONTENT } from "../constants/exports-content";

export function resolveExportErrorMessage(error: ApiErrorPayload): string {
  if (error.code === API_ERROR_CODES.reauthRequired) {
    return EXPORTS_CONTENT.reauthRequiredMessage;
  }
  if (error.code === API_ERROR_CODES.exportAlreadyActive) {
    return EXPORTS_CONTENT.alreadyActiveMessage;
  }
  return formatApiErrorNotice(error);
}
