import {
  buildReportingEndpointsHeader,
  CSP_REPORT_GROUP,
  CSP_REPORT_PATH,
  resolveCspReportEndpointUrl,
} from "./csp-report";

export type SecurityHeader = { key: string; value: string };

export type SecurityHeaderOptions = {
  isDev: boolean;
  isHttps: boolean;
  realtimeWorkerUrl?: string;
  r2AccountId?: string;
  imageHosts?: readonly string[];
  nonce?: string;
  appUrl?: string;
};

export type SecurityHeadersOptions = SecurityHeaderOptions & {
  includeContentSecurityPolicy?: boolean;
};

function realtimeConnectSource(realtimeWorkerUrl: string | undefined): string | null {
  if (!realtimeWorkerUrl) return null;
  try {
    const url = new URL(realtimeWorkerUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const socketProtocol = url.protocol === "https:" ? "wss:" : "ws:";
    return `${socketProtocol}//${url.host}`;
  } catch {
    return null;
  }
}

function r2UploadConnectSource(r2AccountId: string | undefined): string | null {
  if (!r2AccountId) return null;
  if (!/^[a-zA-Z0-9-]+$/.test(r2AccountId)) return null;
  return `https://${r2AccountId}.r2.cloudflarestorage.com`;
}

/**
 * Normalizes optional external image host origins for the CSP allowlist.
 * Only bare https origins are accepted (no credentials, paths, queries, or
 * wildcards) so a misconfigured value can never loosen the policy.
 */
export function normalizeCspImageHosts(hosts: readonly string[] | undefined): string[] {
  if (!hosts) return [];
  const origins = new Set<string>();
  for (const raw of hosts) {
    const value = raw.trim();
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol !== "https:") continue;
      if (url.username || url.password) continue;
      if (url.hostname.includes("*")) continue;
      if (url.pathname !== "/" || url.search || url.hash) continue;
      if (/[\s'";]/.test(value)) continue;
      origins.add(url.origin);
    } catch {
      continue;
    }
  }
  return [...origins];
}

export function parseCspImageHostsEnv(raw: string | undefined): string[] {
  if (!raw) return [];
  return normalizeCspImageHosts(raw.split(","));
}

function buildCspDirectives(
  options: SecurityHeaderOptions,
  styleSources: readonly string[],
): string {
  const nonceSource = options.nonce ? `'nonce-${options.nonce}'` : null;
  const scriptSources = options.isDev
    ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"]
    : nonceSource
      ? ["'self'", nonceSource, "'strict-dynamic'"]
      : ["'self'", "'unsafe-inline'"];
  if (options.isDev && nonceSource) scriptSources.push(nonceSource);
  const connectSources = ["'self'"];
  if (options.isDev) connectSources.push("ws:", "wss:");
  const realtimeSource = realtimeConnectSource(options.realtimeWorkerUrl);
  if (realtimeSource) connectSources.push(realtimeSource);
  const r2Source = r2UploadConnectSource(options.r2AccountId);
  if (r2Source) connectSources.push(r2Source);
  const imageSources = ["'self'", "data:", "blob:"];
  if (r2Source) imageSources.push(r2Source);
  for (const host of normalizeCspImageHosts(options.imageHosts)) imageSources.push(host);
  const mediaSources = ["'self'", "blob:"];
  if (r2Source) mediaSources.push(r2Source);
  const directives = [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    `style-src ${styleSources.join(" ")}`,
    `img-src ${imageSources.join(" ")}`,
    "font-src 'self' data:",
    `media-src ${mediaSources.join(" ")}`,
    `connect-src ${connectSources.join(" ")}`,
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
  ];
  if (!options.isDev) {
    directives.push(`report-uri ${CSP_REPORT_PATH}`);
    if (resolveCspReportEndpointUrl(options.appUrl)) {
      directives.push(`report-to ${CSP_REPORT_GROUP}`);
    }
  }
  if (options.isHttps) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export function buildContentSecurityPolicy(options: SecurityHeaderOptions): string {
  return buildCspDirectives(options, ["'self'", "'unsafe-inline'"]);
}

/**
 * Report-only companion policy for evaluating removal of inline styles before
 * enforcement. Never blocks; enable with CSP_REPORT_ONLY=1 during monitoring.
 */
export function buildReportOnlyContentSecurityPolicy(options: SecurityHeaderOptions): string {
  return buildCspDirectives(options, ["'self'"]);
}

export function buildSecurityHeaders(options: SecurityHeadersOptions): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    ...(options.includeContentSecurityPolicy === false
      ? []
      : [{ key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) }]),
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    { key: "Origin-Agent-Cluster", value: "?1" },
  ];
  if (!options.isDev) {
    const reportingEndpoints = buildReportingEndpointsHeader(options.appUrl);
    if (reportingEndpoints) {
      headers.push({ key: "Reporting-Endpoints", value: reportingEndpoints });
    }
  }
  if (options.isHttps) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }
  return headers;
}
