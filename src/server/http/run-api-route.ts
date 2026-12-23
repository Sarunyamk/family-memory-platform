import { ApiError } from "./api-error";
import { apiErrorResponse, internalErrorResponse } from "./api-error-response";

/**
 * Executes a route handler and maps known ApiError instances to the frozen
 * error envelope. Unknown errors never leak details or stack traces.
 */
export async function runApiRoute(
  requestId: string,
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof ApiError) return apiErrorResponse(error, requestId);
    return internalErrorResponse(requestId);
  }
}
