import { redirect } from "next/navigation";
import type { AuthenticatedUserSession } from "@/server/auth/current-session";

/** Server-side guest guard: signed-in viewers skip the public login page. */
export function redirectIfSignedIn(
  session: AuthenticatedUserSession | null,
  nextPath: string,
): void {
  if (session) redirect(nextPath);
}
