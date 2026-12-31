import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RecoveryCodeBatchList } from "@/components/recovery-codes/recovery-code-batch-list";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { RECOVERY_CODE_REDEEM_CONTENT } from "../constants/recovery-code-redeem-content";
import type { RecoveryCodeRedeemData } from "../types";

/** Public recovery success card: shows the newly issued ten-code batch once. */
export function RecoveryCodeRedeemSuccessCard({ issued }: { issued: RecoveryCodeRedeemData }) {
  return (
    <Card className="border-success/40">
      <CardHeader>
        <CardTitle as="h2">{RECOVERY_CODE_REDEEM_CONTENT.successTitle}</CardTitle>
        <CardDescription>{RECOVERY_CODE_REDEEM_CONTENT.successDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {RECOVERY_CODE_REDEEM_CONTENT.successStatus}
        </p>
        <p className="text-meta font-medium text-warning">
          {RECOVERY_CODE_REDEEM_CONTENT.successOnceNote}
        </p>
        <RecoveryCodeBatchList codes={issued.recoveryCodes} />
        <p className="text-meta text-ink-2">{RECOVERY_CODE_REDEEM_CONTENT.successUsageNote}</p>
      </CardContent>
      <CardFooter>
        <ButtonLink href={AUTH_ROUTES.login} className="w-full sm:w-auto">
          {RECOVERY_CODE_REDEEM_CONTENT.loginLinkLabel}
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
