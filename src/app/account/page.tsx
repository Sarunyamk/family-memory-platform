import { AccountPageView } from "@/features/families/components/account-page-view";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { getPrisma } from "@/server/db/prisma";
import { listOwnCreationGrants } from "@/server/families/creation-grants";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AccountPage() {
  const { session, viewer } = await loadViewerPageContext("/account");
  const grants = await listOwnCreationGrants({ db: getPrisma(), actor: session.user });
  const availableCreationGrants = grants.grants.filter((grant) => grant.status === "unused").length;
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <AccountPageView
        viewer={viewer}
        displayName={session.user.name}
        availableCreationGrants={availableCreationGrants}
      />
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/account", AccountPage);
