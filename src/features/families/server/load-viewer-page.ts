import { requireViewerSessionOrRedirect } from "@/features/auth/server/require-viewer-session-or-redirect";
import type { AuthenticatedUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { getViewerContext, type ViewerContext } from "@/server/families/viewer-context";

export type ViewerPageContext = {
  session: AuthenticatedUserSession;
  viewer: ViewerContext;
};

export async function loadViewerPageContext(nextPath: string): Promise<ViewerPageContext> {
  const session = await requireViewerSessionOrRedirect(nextPath);
  const viewer = await getViewerContext({ db: getPrisma(), actor: session.user });
  return { session, viewer };
}
