import { randomUUID } from "node:crypto";
import { ButtonLink } from "@/components/ui/button-link";
import { MyExportsExplorer } from "@/features/exports/components/my-exports-explorer";
import { EXPORTS_CONTENT } from "@/features/exports/constants/exports-content";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { getPrisma } from "@/server/db/prisma";
import { listUserExports } from "@/server/exports/me-exports";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AccountExportsPage() {
  const { session, viewer } = await loadViewerPageContext("/account/exports");
  const data = await listUserExports({
    db: getPrisma(),
    actor: session.user,
    query: { limit: 20 },
    requestId: randomUUID(),
  });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {EXPORTS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{EXPORTS_CONTENT.pageEyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {EXPORTS_CONTENT.pageTitle}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {EXPORTS_CONTENT.pageDescription}
            </p>
          </header>
        </div>
        <MyExportsExplorer initialExports={data.exports} initialPageInfo={data.pageInfo} />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/account/exports", AccountExportsPage);
