import { logServerError } from "@/server/observability/server-logger";
import { logApiAccess } from "./access-log";
import { runWithAccessLogContext } from "./access-log-context";
import { ApiError } from "./api-error";
import { apiErrorResponse, internalErrorResponse } from "./api-error-response";

/**
 * Executes a route handler inside an isolated access-log context, maps known
 * ApiError instances to the frozen error envelope, logs redacted unknown
 * errors, and emits one structured access-log line per invocation (including
 * the resolved actorId when session resolution attached one). Unknown errors
 * never leak details or stack traces.
 */
export function runApiRoute(
  request: Request,
  requestId: string,
  handler: () => Promise<Response>,
): Promise<Response> {
  return runWithAccessLogContext(async () => {
    const startedAtMs = Date.now();
    try {
      const response = await handler();
      logApiAccess({ request, requestId, status: response.status, startedAtMs });
      return response;
    } catch (error) {
      if (error instanceof ApiError) {
        const response = apiErrorResponse(error, requestId);
        logApiAccess({ request, requestId, status: response.status, startedAtMs });
        return response;
      }
      logServerError("api.unhandled_error", {
        requestId,
        errorType: error instanceof Error ? error.name : typeof error,
      });
      const response = internalErrorResponse(requestId);
      logApiAccess({ request, requestId, status: response.status, startedAtMs });
      return response;
    }
  });
}
