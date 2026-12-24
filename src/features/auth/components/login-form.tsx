"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { INVITE_CONTENT } from "../constants/invite-content";
import { LOGIN_CONTENT } from "../constants/login-content";
import { useLoginForm } from "../hooks/use-login-form";
import { AuthErrorSummary } from "./auth-error-summary";
import { PassphraseField } from "./passphrase-field";
import { RememberDeviceField } from "./remember-device-field";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const { register, errors, isSubmitting, submitError, submit } = useLoginForm(nextPath);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{LOGIN_CONTENT.cardTitle}</CardTitle>
        <CardDescription>{LOGIN_CONTENT.cardDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {submitError ? (
            <AuthErrorSummary title={LOGIN_CONTENT.errorTitle} message={submitError} />
          ) : null}
          <TextField
            id="login-username"
            label={LOGIN_CONTENT.usernameLabel}
            placeholder={LOGIN_CONTENT.usernamePlaceholder}
            autoComplete="username"
            error={errors.username?.message}
            {...register("username")}
          />
          <PassphraseField
            id="login-passphrase"
            label={LOGIN_CONTENT.passphraseLabel}
            placeholder={LOGIN_CONTENT.passphrasePlaceholder}
            hint={LOGIN_CONTENT.passphraseHint}
            autoComplete="current-password"
            error={errors.passphrase?.message}
            {...register("passphrase")}
          />
          <RememberDeviceField id="login-remember-device" {...register("rememberDevice")} />
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? LOGIN_CONTENT.submitPendingLabel : LOGIN_CONTENT.submitLabel}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-between">
        <ButtonLink href={AUTH_ROUTES.invite} variant="ghost">
          {INVITE_CONTENT.ctaLabel}
        </ButtonLink>
        <ButtonLink href={AUTH_ROUTES.recovery} variant="ghost">
          {LOGIN_CONTENT.recoveryLinkLabel}
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
