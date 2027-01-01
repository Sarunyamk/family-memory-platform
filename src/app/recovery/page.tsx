import { ButtonLink } from "@/components/ui/button-link";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { RecoveryHelpCard } from "@/features/auth/components/recovery-help-card";
import { RecoveryRedeemFlow } from "@/features/auth/components/recovery-redeem-flow";
import { AUTH_ROUTES } from "@/features/auth/constants/auth-routes";
import { RECOVERY_CONTENT } from "@/features/auth/constants/recovery-content";
import { withPageAccessLog } from "@/server/observability/page-access-log";

// Inline scripts need the per-request CSP nonce applied by src/proxy.ts.
export const dynamic = "force-dynamic";

type RecoveryPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

async function RecoveryPage({ searchParams }: RecoveryPageProps) {
  const params = await searchParams;
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;
  const token = typeof rawToken === "string" && rawToken.length > 0 ? rawToken : null;
  return (
    <AuthScreenLayout
      title={RECOVERY_CONTENT.title}
      description={RECOVERY_CONTENT.description}
      topAction={
        <ButtonLink href={AUTH_ROUTES.home} variant="secondary">
          {RECOVERY_CONTENT.topActionLabel}
        </ButtonLink>
      }
    >
      {token ? <RecoveryRedeemFlow /> : <RecoveryHelpCard />}
    </AuthScreenLayout>
  );
}

export default withPageAccessLog("/recovery", RecoveryPage);
