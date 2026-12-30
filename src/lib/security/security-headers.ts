export type SecurityHeader = { key: string; value: string };

export type SecurityHeaderOptions = {
  isDev: boolean;
  isHttps: boolean;
  realtimeWorkerUrl?: string;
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

export function buildContentSecurityPolicy(options: SecurityHeaderOptions): string {
  const scriptSrc = options.isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : "'self' 'unsafe-inline'";
  const connectSources = ["'self'"];
  if (options.isDev) connectSources.push("ws:", "wss:");
  const realtimeSource = realtimeConnectSource(options.realtimeWorkerUrl);
  if (realtimeSource) connectSources.push(realtimeSource);
  const imageSources = ["'self'", "data:", "blob:", "https:"];
  if (options.isDev) imageSources.push("http:");
  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imageSources.join(" ")}`,
    "font-src 'self' data:",
    "media-src 'self' blob: https:",
    `connect-src ${connectSources.join(" ")}`,
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
  ];
  if (options.isHttps) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export function buildSecurityHeaders(options: SecurityHeaderOptions): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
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
  if (options.isHttps) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }
  return headers;
}
