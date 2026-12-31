import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { RECOVERY_REDEEM_CONTENT } from "../constants/recovery-content";

export function RecoveryRedeemSuccessCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{RECOVERY_REDEEM_CONTENT.successTitle}</CardTitle>
        <CardDescription>{RECOVERY_REDEEM_CONTENT.successDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <p
          role="status"
          className="rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {RECOVERY_REDEEM_CONTENT.successTitle}
        </p>
      </CardContent>
      <CardFooter>
        <ButtonLink href={AUTH_ROUTES.login}>
          {RECOVERY_REDEEM_CONTENT.successLoginLabel}
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
