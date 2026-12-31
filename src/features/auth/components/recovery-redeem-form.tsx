"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { PASSPHRASE_HINT } from "../constants/passphrase-content";
import { RECOVERY_REDEEM_CONTENT } from "../constants/recovery-content";
import { useRecoveryRedeemForm } from "../hooks/use-recovery-redeem-form";
import { AuthErrorSummary } from "./auth-error-summary";
import { PassphraseField } from "./passphrase-field";

export function RecoveryRedeemForm({ onSuccess }: { onSuccess: () => void }) {
  const { register, errors, isSubmitting, submitError, submit } = useRecoveryRedeemForm({
    onSuccess,
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{RECOVERY_REDEEM_CONTENT.formTitle}</CardTitle>
        <CardDescription>{RECOVERY_REDEEM_CONTENT.formDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {submitError ? (
            <AuthErrorSummary title={RECOVERY_REDEEM_CONTENT.errorTitle} message={submitError} />
          ) : null}
          <TextField
            id="recovery-code"
            label={RECOVERY_REDEEM_CONTENT.codeLabel}
            placeholder={RECOVERY_REDEEM_CONTENT.codePlaceholder}
            hint={RECOVERY_REDEEM_CONTENT.codeHint}
            error={errors.code?.message}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            spellCheck={false}
            {...register("code")}
          />
          <PassphraseField
            id="recovery-new-passphrase"
            label={RECOVERY_REDEEM_CONTENT.newPassphraseLabel}
            placeholder={RECOVERY_REDEEM_CONTENT.newPassphrasePlaceholder}
            hint={PASSPHRASE_HINT}
            autoComplete="new-password"
            error={errors.newPassphrase?.message}
            {...register("newPassphrase")}
          />
          <PassphraseField
            id="recovery-confirm-passphrase"
            label={RECOVERY_REDEEM_CONTENT.confirmPassphraseLabel}
            placeholder={RECOVERY_REDEEM_CONTENT.confirmPassphrasePlaceholder}
            autoComplete="new-password"
            error={errors.confirmPassphrase?.message}
            {...register("confirmPassphrase")}
          />
          <p className="text-meta text-muted">{RECOVERY_REDEEM_CONTENT.note}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? RECOVERY_REDEEM_CONTENT.submitPendingLabel
                : RECOVERY_REDEEM_CONTENT.submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
