import { NextResponse, type NextRequest } from "next/server";
import { CSRF_COOKIE_NAME } from "./lib/constants/auth";
import { buildCsrfCookieOptions, resolveCsrfTokenForCookie } from "./lib/security/csrf";
import {
  buildContentSecurityPolicy,
  buildReportOnlyContentSecurityPolicy,
  parseCspImageHostsEnv,
} from "./lib/security/security-headers";

function createNonce(): string {
  return globalThis.crypto.randomUUID().replace(/-/g, "");
}

/**
 * Per-request script nonce for the production CSP (`strict-dynamic`) and the
 * readable double-submit CSRF cookie (`or_csrf`) used by mutation fetches.
 * Next reads the nonce from the Content-Security-Policy request header and
 * stamps it onto the inline bootstrap/flight scripts it renders.
 */
export function proxy(request: NextRequest): NextResponse {
  const nonce = createNonce();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const isHttps = appUrl.startsWith("https://");
  const cspOptions = {
    isDev: process.env.NODE_ENV === "development",
    isHttps,
    realtimeWorkerUrl: process.env.REALTIME_WORKER_URL,
    r2AccountId: process.env.R2_ACCOUNT_ID,
    imageHosts: parseCspImageHostsEnv(process.env.CSP_IMAGE_HOSTS),
    appUrl,
    nonce,
  };
  const csp = buildContentSecurityPolicy(cspOptions);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (process.env.CSP_REPORT_ONLY === "1") {
    response.headers.set(
      "Content-Security-Policy-Report-Only",
      buildReportOnlyContentSecurityPolicy(cspOptions),
    );
  }

  const existingCsrfToken = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const csrfToken = resolveCsrfTokenForCookie(existingCsrfToken);
  if (csrfToken !== existingCsrfToken) {
    response.cookies.set(CSRF_COOKIE_NAME, csrfToken, buildCsrfCookieOptions(isHttps));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
