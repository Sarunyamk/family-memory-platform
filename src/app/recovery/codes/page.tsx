import { ButtonLink } from "@/components/ui/button-link";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { RecoveryCodeRedeemFlow } from "@/features/auth/components/recovery-code-redeem-flow";
import { AUTH_ROUTES } from "@/features/auth/constants/auth-routes";
import { RECOVERY_CODE_REDEEM_CONTENT } from "@/features/auth/constants/recovery-code-redeem-content";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

function RecoveryCodesPage() {
  return (
    <AuthScreenLayout
      title={RECOVERY_CODE_REDEEM_CONTENT.pageTitle}
      description={RECOVERY_CODE_REDEEM_CONTENT.pageDescription}
      topAction={
        <ButtonLink href={AUTH_ROUTES.recovery} variant="secondary">
          {RECOVERY_CODE_REDEEM_CONTENT.topActionLabel}
        </ButtonLink>
      }
    >
      <RecoveryCodeRedeemFlow />
    </AuthScreenLayout>
  );
}

export default withPageAccessLog("/recovery/codes", RecoveryCodesPage);
