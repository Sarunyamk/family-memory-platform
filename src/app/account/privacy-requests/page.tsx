import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { MyPrivacyRequestsExplorer } from "@/features/privacy-requests/components/my-privacy-requests-explorer";
import { PRIVACY_REQUESTS_CONTENT } from "@/features/privacy-requests/constants/privacy-requests-content";
import { getPrisma } from "@/server/db/prisma";
import { listOwnPrivacyRequests } from "@/server/privacy/privacy-requests";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AccountPrivacyRequestsPage() {
  const { session, viewer } = await loadViewerPageContext("/account/privacy-requests");
  const initialRequests = await listOwnPrivacyRequests({ db: getPrisma(), actor: session.user });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {PRIVACY_REQUESTS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">
              {PRIVACY_REQUESTS_CONTENT.pageEyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {PRIVACY_REQUESTS_CONTENT.pageTitle}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {PRIVACY_REQUESTS_CONTENT.pageDescription}
            </p>
          </header>
        </div>
        <MyPrivacyRequestsExplorer initialRequests={initialRequests} />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/account/privacy-requests", AccountPrivacyRequestsPage);
