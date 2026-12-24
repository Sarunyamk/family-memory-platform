import { AccountPageView } from "@/features/families/components/account-page-view";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { session, viewer } = await loadViewerPageContext("/account");
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <AccountPageView viewer={viewer} displayName={session.user.name} />
    </FamilyAppShell>
  );
}
