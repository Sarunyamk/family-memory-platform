"use client";

import { Button } from "@/components/ui/button";
import { INVITE_CONTENT } from "../constants/invite-content";
import { PASSPHRASE_HINT } from "../constants/passphrase-content";
import { useInviteNewAccountForm } from "../hooks/use-invite-new-account-form";
import type { InvitationRedemptionData } from "../types";
import { AuthErrorSummary } from "./auth-error-summary";
import { InviteDeclineButton } from "./invite-decline-button";
import { PassphraseField } from "./passphrase-field";

export type InviteNewAccountFormProps = {
  token: string;
  activationCode: string;
  onAccepted: (result: InvitationRedemptionData) => void;
  onDeclined: (result: InvitationRedemptionData) => void;
};

export function InviteNewAccountForm({
  token,
  activationCode,
  onAccepted,
  onDeclined,
}: InviteNewAccountFormProps) {
  const { register, errors, isSubmitting, submitError, submit } = useInviteNewAccountForm({
    token,
    activationCode,
    onAccepted,
  });

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-background/60 p-4">
      <div className="flex flex-col gap-1">
        <p className="text-label font-semibold text-foreground">
          {INVITE_CONTENT.newAccount.formTitle}
        </p>
        <p className="text-meta text-ink-2">{INVITE_CONTENT.newAccount.formDescription}</p>
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {submitError ? (
          <AuthErrorSummary title={INVITE_CONTENT.newAccount.errorTitle} message={submitError} />
        ) : null}
        <PassphraseField
          id="invite-new-passphrase"
          label={INVITE_CONTENT.newAccount.passphraseLabel}
          hint={PASSPHRASE_HINT}
          placeholder={INVITE_CONTENT.newAccount.passphrasePlaceholder}
          autoComplete="new-password"
          error={errors.newPassphrase?.message}
          {...register("newPassphrase")}
        />
        <PassphraseField
          id="invite-confirm-passphrase"
          label={INVITE_CONTENT.newAccount.confirmLabel}
          placeholder={INVITE_CONTENT.newAccount.confirmPlaceholder}
          autoComplete="new-password"
          error={errors.confirmPassphrase?.message}
          {...register("confirmPassphrase")}
        />
        <div className="flex flex-wrap items-start gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? INVITE_CONTENT.newAccount.acceptPendingLabel
              : INVITE_CONTENT.newAccount.acceptLabel}
          </Button>
          <InviteDeclineButton
            token={token}
            activationCode={activationCode}
            onDeclined={onDeclined}
          />
        </div>
      </form>
    </div>
  );
}
