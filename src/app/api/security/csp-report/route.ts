import {
  CSP_REPORT_MAX_BYTES,
  isCspReportContentType,
  summarizeCspReports,
} from "@/lib/security/csp-report";
import { getPrisma } from "@/server/db/prisma";
import { readLimitedTextBody } from "@/server/http/read-limited-body";
import { logServerWarn } from "@/server/observability/server-logger";
import { consumeCspReportRateLimit } from "@/server/rate-limit/csp-report-rate-limit";

export const dynamic = "force-dynamic";

function noContent(): Response {
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

/**
 * Browser CSP violation report collector: no session/CSRF (reports are sent
 * by the browser), body ≤16 KiB, per-IP dropped silently over the limit, and
 * only bounded summaries logged through the redacted structured logger.
 */
export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get("content-type");
  if (!isCspReportContentType(contentType)) return noContent();

  const rawBody = await readLimitedTextBody(request, CSP_REPORT_MAX_BYTES);
  if (rawBody === null) return noContent();

  let allowed = false;
  try {
    allowed = await consumeCspReportRateLimit(request, getPrisma());
  } catch {
    return noContent();
  }
  if (!allowed) return noContent();

  for (const report of summarizeCspReports(contentType, rawBody)) {
    logServerWarn("security.csp_violation", {
      directive: report.directive,
      blockedUri: report.blockedUri,
      documentUri: report.documentUri,
    });
  }
  return noContent();
}
