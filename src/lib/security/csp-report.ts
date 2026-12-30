export const CSP_REPORT_PATH = "/api/security/csp-report";
export const CSP_REPORT_GROUP = "csp-endpoint";
export const CSP_REPORT_MAX_BYTES = 16 * 1024;
export const CSP_REPORT_MAX_ITEMS = 10;

const MAX_DIRECTIVE_LENGTH = 80;
const MAX_URI_LENGTH = 300;

export type CspReportContentKind = "legacy" | "reporting";

export type CspViolationSummary = {
  directive: string;
  blockedUri: string;
  documentUri: string;
};

export function resolveCspReportEndpointUrl(appUrl: string | null | undefined): string | null {
  if (!appUrl) return null;
  try {
    const url = new URL(appUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return `${url.origin}${CSP_REPORT_PATH}`;
  } catch {
    return null;
  }
}

export function buildReportingEndpointsHeader(appUrl: string | null | undefined): string | null {
  const endpoint = resolveCspReportEndpointUrl(appUrl);
  return endpoint ? `${CSP_REPORT_GROUP}="${endpoint}"` : null;
}

export function isCspReportContentType(
  contentType: string | null | undefined,
): CspReportContentKind | null {
  const type = contentType?.split(";")[0]?.trim().toLowerCase();
  if (type === "application/csp-report") return "legacy";
  if (type === "application/reports+json") return "reporting";
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function readDirective(record: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const raw = readText(record[key], MAX_DIRECTIVE_LENGTH);
    if (raw) return raw.split(/\s+/)[0] ?? "";
  }
  return "";
}

function toSummary(
  record: Record<string, unknown>,
  directiveKeys: readonly string[],
  blockedKeys: readonly string[],
  documentKeys: readonly string[],
): CspViolationSummary | null {
  const directive = readDirective(record, directiveKeys);
  if (!directive) return null;
  const blockedUri =
    blockedKeys.map((key) => readText(record[key], MAX_URI_LENGTH)).find(Boolean) ?? "unknown";
  const documentUri =
    documentKeys.map((key) => readText(record[key], MAX_URI_LENGTH)).find(Boolean) ?? "unknown";
  return { directive, blockedUri, documentUri };
}

/**
 * Parses browser CSP report payloads (report-uri `application/csp-report` and
 * Reporting API `application/reports+json`) into bounded, log-safe summaries.
 * Invalid, oversized, or unsupported payloads yield an empty list.
 */
export function summarizeCspReports(
  contentType: string | null | undefined,
  rawBody: string,
): CspViolationSummary[] {
  const kind = isCspReportContentType(contentType);
  if (!kind || rawBody.length === 0 || rawBody.length > CSP_REPORT_MAX_BYTES) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return [];
  }

  if (kind === "legacy") {
    if (!isRecord(parsed) || !isRecord(parsed["csp-report"])) return [];
    const summary = toSummary(
      parsed["csp-report"],
      ["effective-directive", "violated-directive"],
      ["blocked-uri"],
      ["document-uri"],
    );
    return summary ? [summary] : [];
  }

  if (!Array.isArray(parsed)) return [];
  const summaries: CspViolationSummary[] = [];
  for (const item of parsed.slice(0, CSP_REPORT_MAX_ITEMS)) {
    if (!isRecord(item) || item.type !== "csp-violation" || !isRecord(item.body)) continue;
    const summary = toSummary(
      item.body,
      ["effectiveDirective", "violatedDirective", "effective-directive", "violated-directive"],
      ["blockedURL", "blocked-uri", "blockedUri"],
      ["documentURL", "document-uri", "documentUri"],
    );
    if (summary) summaries.push(summary);
  }
  return summaries;
}
