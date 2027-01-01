import { randomUUID } from "node:crypto";
import type { ReactNode } from "react";
import { classifyAccessOutcome, type AccessLogOutcome } from "@/server/http/access-log";
import { getAccessLogActorId, runWithAccessLogContext } from "@/server/http/access-log-context";
import { logServerError, logServerInfo } from "./server-logger";

const PAGE_ACCESS_METHOD = "GET";
const DYNAMIC_SEGMENT_PATTERN = /\[[^\]]+\]/g;
const REDIRECT_ERROR_CODE = "NEXT_REDIRECT";
const HTTP_FALLBACK_ERROR_CODE = "NEXT_HTTP_ERROR_FALLBACK";
const REDIRECT_STATUS_CODES = [303, 307, 308] as const;
const HTTP_FALLBACK_STATUS_CODES = [401, 403, 404] as const;

type PageRenderResult = ReactNode | Promise<ReactNode>;

export type PageErrorClassification = {
  status: number;
  outcome: AccessLogOutcome;
  controlFlow: boolean;
};

/** Collapses dynamic page route segments to the same `:id` shape used by API access logs. */
export function normalizePageAccessRoute(route: string): string {
  return route.replace(DYNAMIC_SEGMENT_PATTERN, ":id");
}

function readErrorDigest(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("digest" in error)) return null;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" ? digest : null;
}

/**
 * Classifies the thrown values used by Next.js for redirects and not-found
 * fallbacks as control flow (re-thrown, no error log), and any other error as
 * a server error. Only the digest shape is inspected; messages never reach logs.
 */
export function classifyPageThrownError(error: unknown): PageErrorClassification {
  const digest = readErrorDigest(error);
  if (digest) {
    const parts = digest.split(";");
    if (parts[0] === REDIRECT_ERROR_CODE) {
      const parsedStatus = Number(parts.at(-2));
      const status = REDIRECT_STATUS_CODES.find((code) => code === parsedStatus) ?? 307;
      return { status, outcome: classifyAccessOutcome(status), controlFlow: true };
    }
    if (parts[0] === HTTP_FALLBACK_ERROR_CODE) {
      const parsedStatus = Number(parts[1]);
      const status = HTTP_FALLBACK_STATUS_CODES.find((code) => code === parsedStatus);
      if (status) return { status, outcome: classifyAccessOutcome(status), controlFlow: true };
    }
  }
  return { status: 500, outcome: "server_error", controlFlow: false };
}

/**
 * Emits one structured page-render access-log line. Route templates are
 * normalized and query strings are never accepted, so URLs/tokens/cookies are
 * excluded; actorId is attached only when session resolution ran for this render.
 */
export function logPageAccess(params: {
  route: string;
  requestId: string;
  status: number;
  startedAtMs: number;
  nowMs?: number;
}): void {
  const actorId = getAccessLogActorId();
  logServerInfo("page.request", {
    requestId: params.requestId,
    ...(actorId ? { actorId } : {}),
    method: PAGE_ACCESS_METHOD,
    route: normalizePageAccessRoute(params.route),
    status: params.status,
    outcome: classifyAccessOutcome(params.status),
    durationMs: Math.max(0, Math.round((params.nowMs ?? Date.now()) - params.startedAtMs)),
  });
}

function wrapPage<Props>(
  route: string,
  page: (props: Props) => PageRenderResult,
): (props: Props) => Promise<ReactNode> {
  return async function PageWithAccessLog(props: Props): Promise<ReactNode> {
    const requestId = randomUUID();
    const startedAtMs = Date.now();
    return runWithAccessLogContext(async () => {
      try {
        const result = await page(props);
        logPageAccess({ route, requestId, status: 200, startedAtMs });
        return result;
      } catch (error) {
        const classification = classifyPageThrownError(error);
        if (!classification.controlFlow) {
          logServerError("page.unhandled_error", {
            requestId,
            route: normalizePageAccessRoute(route),
            errorType: error instanceof Error ? error.name : typeof error,
          });
        }
        logPageAccess({ route, requestId, status: classification.status, startedAtMs });
        throw error;
      }
    });
  };
}

export function withPageAccessLog(
  route: string,
  page: () => PageRenderResult,
): () => Promise<ReactNode>;
export function withPageAccessLog<Props extends object>(
  route: string,
  page: (props: Props) => PageRenderResult,
): (props: Props) => Promise<ReactNode>;
export function withPageAccessLog<Props>(
  route: string,
  page: (props: Props) => PageRenderResult,
): (props: Props) => Promise<ReactNode> {
  return wrapPage(route, page);
}
