import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "./lib/security/security-headers";

function createNonce(): string {
  return globalThis.crypto.randomUUID().replace(/-/g, "");
}

/**
 * Per-request script nonce for the production CSP (`strict-dynamic`).
 * Next reads the nonce from the Content-Security-Policy request header and
 * stamps it onto the inline bootstrap/flight scripts it renders.
 */
export function proxy(request: NextRequest): NextResponse {
  const nonce = createNonce();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const csp = buildContentSecurityPolicy({
    isDev: process.env.NODE_ENV === "development",
    isHttps: appUrl.startsWith("https://"),
    realtimeWorkerUrl: process.env.REALTIME_WORKER_URL,
    nonce,
  });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
