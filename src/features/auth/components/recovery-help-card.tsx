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
import { RECOVERY_CONTENT } from "../constants/recovery-content";

export function RecoveryHelpCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{RECOVERY_CONTENT.cardTitle}</CardTitle>
        <CardDescription>{RECOVERY_CONTENT.intro}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-body text-foreground">
          {RECOVERY_CONTENT.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="rounded-md border border-border bg-gold-pale/60 p-4">
          <p className="text-label font-semibold text-foreground">{RECOVERY_CONTENT.noticeTitle}</p>
          <p className="mt-1 text-meta text-ink-2">{RECOVERY_CONTENT.noticeBody}</p>
        </div>
        <div className="flex flex-col gap-2 rounded-md border border-border bg-background/60 p-4">
          <p className="text-label font-semibold text-foreground">
            {RECOVERY_CONTENT.recoveryCodesHeading}
          </p>
          <p className="text-meta text-ink-2">{RECOVERY_CONTENT.recoveryCodesNote}</p>
          <div className="mt-1">
            <ButtonLink href={AUTH_ROUTES.recoveryCodes} variant="secondary">
              {RECOVERY_CONTENT.recoveryCodesLinkLabel}
            </ButtonLink>
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-between">
        <ButtonLink href={AUTH_ROUTES.login}>{RECOVERY_CONTENT.loginLinkLabel}</ButtonLink>
        <ButtonLink href={AUTH_ROUTES.invite} variant="secondary">
          {RECOVERY_CONTENT.inviteLinkLabel}
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
