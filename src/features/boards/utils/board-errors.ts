import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";

export function isBoardRevisionConflict(error: ApiErrorPayload): boolean {
  return error.code === API_ERROR_CODES.revisionConflict;
}

export function isBoardNotFound(error: ApiErrorPayload): boolean {
  return error.code === API_ERROR_CODES.notFoundOrNoAccess;
}
