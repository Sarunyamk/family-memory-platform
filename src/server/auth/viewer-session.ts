import { cache } from "react";
import { headers } from "next/headers";
import { getCurrentUserSessionFromHeaders, type AuthenticatedUserSession } from "./current-session";

/**
 * Request-scoped session lookup for Server Components. Uses the same policy
 * enforcement as API routes so idle/absolute expiry and Inactive accounts apply
 * to page rendering too.
 */
export const getViewerSession = cache(async (): Promise<AuthenticatedUserSession | null> => {
  const requestHeaders = new Headers(await headers());
  return getCurrentUserSessionFromHeaders(requestHeaders);
});
