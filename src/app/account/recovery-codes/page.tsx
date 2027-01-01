import { ButtonLink } from "@/components/ui/button-link";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadViewerPageContext } from "@/features/families/server/load-viewer-page";
import { AccountRecoveryCodesExplorer } from "@/features/recovery-codes/components/account-recovery-codes-explorer";
import { RECOVERY_CODES_CONTENT } from "@/features/recovery-codes/constants/recovery-codes-content";
import { loadAccountRecoveryCodesPageData } from "@/features/recovery-codes/server/load-account-recovery-codes-page-data";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

async function AccountRecoveryCodesPage() {
  const { session, viewer } = await loadViewerPageContext("/account/recovery-codes");
  const initialStatus = await loadAccountRecoveryCodesPageData({ actor: session.user });
  return (
    <FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {RECOVERY_CODES_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">
              {RECOVERY_CODES_CONTENT.pageEyebrow}
            </p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {RECOVERY_CODES_CONTENT.pageTitle}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {RECOVERY_CODES_CONTENT.pageDescription}
            </p>
          </header>
        </div>
        <AccountRecoveryCodesExplorer initialStatus={initialStatus} />
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/account/recovery-codes", AccountRecoveryCodesPage);
