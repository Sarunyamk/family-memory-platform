import { redirect } from "next/navigation";
import type { AuthenticatedUserSession } from "@/server/auth/current-session";
import { getViewerSession } from "@/server/auth/viewer-session";
import { buildLoginHref } from "../utils/build-login-href";

/** Server-page guard: signed-out visitors go to login with a safe return path. */
export async function requireViewerSessionOrRedirect(
  nextPath: string,
): Promise<AuthenticatedUserSession> {
  const session = await getViewerSession();
  if (!session) redirect(buildLoginHref(nextPath));
  return session;
}
