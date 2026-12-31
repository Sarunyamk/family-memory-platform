import { logServerInfo } from "@/server/observability/server-logger";
import { getAccessLogActorId } from "./access-log-context";

export type ApiAccessOutcome = "success" | "redirect" | "client_error" | "server_error";

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const RESET_PASSWORD_TOKEN_PATTERN = /^(\/api\/auth\/reset-password)\/[^/]+/i;

export function normalizeAccessLogRoute(url: URL): string {
  const redactedAuthPath = url.pathname.replace(RESET_PASSWORD_TOKEN_PATTERN, "$1/:token");
  return redactedAuthPath.replace(UUID_PATTERN, ":id");
}

export function classifyAccessOutcome(status: number): ApiAccessOutcome {
  if (status >= 500) return "server_error";
  if (status >= 400) return "client_error";
  if (status >= 300) return "redirect";
  return "success";
}

/**
 * Emits one structured access-log line per API route invocation. Only method,
 * normalized route (query stripped, UUIDs collapsed), optional resolved actorId
 * from the request context, status, outcome, requestId and latency are recorded
 * — never headers, cookies, bodies, or signed URLs.
 */
export function logApiAccess(params: {
  request: Request;
  requestId: string;
  status: number;
  startedAtMs: number;
  nowMs?: number;
}): void {
  const url = new URL(params.request.url);
  const finishedAtMs = params.nowMs ?? Date.now();
  const actorId = getAccessLogActorId();
  logServerInfo("api.request", {
    requestId: params.requestId,
    ...(actorId ? { actorId } : {}),
    method: params.request.method.toUpperCase(),
    route: normalizeAccessLogRoute(url),
    status: params.status,
    outcome: classifyAccessOutcome(params.status),
    durationMs: Math.max(0, Math.round(finishedAtMs - params.startedAtMs)),
  });
}
