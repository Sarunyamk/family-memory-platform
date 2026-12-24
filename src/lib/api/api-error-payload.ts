import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import type { ApiErrorPayload } from "./api-envelope";

/**
 * Client-side fallback when a request fails before reaching the API envelope
 * (network error, proxy HTML page, malformed JSON). Uses the frozen error
 * catalog so UI copy stays centralized.
 */
export function createFallbackApiErrorPayload(): ApiErrorPayload {
  return {
    code: API_ERROR_CODES.internalError,
    message: API_ERROR_MESSAGES.internalError,
  };
}
