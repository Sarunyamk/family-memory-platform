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
import { useInviteInspectForm } from "../hooks/use-invite-inspect-form";
import type { InviteInspectionPayload } from "../types";
import { AuthErrorSummary } from "./auth-error-summary";

export type InviteInspectFormProps = {
  initialToken: string | null;
  onInspected: (payload: InviteInspectionPayload) => void;
};

export function InviteInspectForm({ initialToken, onInspected }: InviteInspectFormProps) {
  const { register, errors, isSubmitting, submitError, hasPrefilledLink, useAnotherLink, submit } =
    useInviteInspectForm({ initialToken, onInspected });

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{INVITE_CONTENT.inspect.cardTitle}</CardTitle>
        <CardDescription>{INVITE_CONTENT.inspect.cardDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {submitError ? (
            <AuthErrorSummary title={INVITE_CONTENT.inspect.errorTitle} message={submitError} />
          ) : null}
          {hasPrefilledLink ? (
            <div className="flex flex-col items-start gap-2 rounded-md border border-border bg-primary-soft/60 p-4">
              <p className="text-label font-semibold text-foreground">
                {INVITE_CONTENT.inspect.linkReceivedTitle}
              </p>
              <p className="text-meta text-ink-2">
                {INVITE_CONTENT.inspect.linkReceivedDescription}
              </p>
              <input type="hidden" {...register("inviteLink")} />
              <Button type="button" variant="ghost" onClick={useAnotherLink}>
                {INVITE_CONTENT.inspect.useOtherLinkLabel}
              </Button>
            </div>
          ) : (
            <TextField
              id="invite-link"
              label={INVITE_CONTENT.inspect.linkLabel}
              placeholder={INVITE_CONTENT.inspect.linkPlaceholder}
              autoComplete="off"
              error={errors.inviteLink?.message}
              {...register("inviteLink")}
            />
          )}
          <TextField
            id="invite-activation-code"
            label={INVITE_CONTENT.inspect.activationCodeLabel}
            placeholder={INVITE_CONTENT.inspect.activationCodePlaceholder}
            inputMode="numeric"
            autoComplete="one-time-code"
            hint={INVITE_CONTENT.inspect.activationCodeHint}
            error={errors.activationCode?.message}
            {...register("activationCode")}
          />
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? INVITE_CONTENT.inspect.submitPendingLabel
              : INVITE_CONTENT.inspect.submitLabel}
          </Button>
        </form>
      </CardContent>
      <CardFooter>
        <ButtonLink href={AUTH_ROUTES.login} variant="ghost">
          {INVITE_CONTENT.inspect.loginLinkLabel}
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
