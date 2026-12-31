"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { PASSPHRASE_HINT } from "../constants/passphrase-content";
import { RECOVERY_CODE_REDEEM_CONTENT } from "../constants/recovery-code-redeem-content";
import { useRecoveryCodeRedeemForm } from "../hooks/use-recovery-code-redeem-form";
import type { RecoveryCodeRedeemData } from "../types";
import { AuthErrorSummary } from "./auth-error-summary";
import { PassphraseField } from "./passphrase-field";

export function RecoveryCodeRedeemForm({
  onSuccess,
}: {
  onSuccess: (issued: RecoveryCodeRedeemData) => void;
}) {
  const { register, errors, isSubmitting, submitError, submit } = useRecoveryCodeRedeemForm({
    onSuccess,
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{RECOVERY_CODE_REDEEM_CONTENT.formTitle}</CardTitle>
        <CardDescription>{RECOVERY_CODE_REDEEM_CONTENT.formDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {submitError ? (
            <AuthErrorSummary
              title={RECOVERY_CODE_REDEEM_CONTENT.errorTitle}
              message={submitError}
            />
          ) : null}
          <TextField
            id="recovery-codes-username"
            label={RECOVERY_CODE_REDEEM_CONTENT.usernameLabel}
            placeholder={RECOVERY_CODE_REDEEM_CONTENT.usernamePlaceholder}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            error={errors.username?.message}
            {...register("username")}
          />
          <TextField
            id="recovery-codes-code"
            label={RECOVERY_CODE_REDEEM_CONTENT.codeLabel}
            placeholder={RECOVERY_CODE_REDEEM_CONTENT.codePlaceholder}
            hint={RECOVERY_CODE_REDEEM_CONTENT.codeHint}
            autoComplete="one-time-code"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={64}
            error={errors.code?.message}
            {...register("code")}
          />
          <PassphraseField
            id="recovery-codes-new-passphrase"
            label={RECOVERY_CODE_REDEEM_CONTENT.newPassphraseLabel}
            placeholder={RECOVERY_CODE_REDEEM_CONTENT.newPassphrasePlaceholder}
            hint={PASSPHRASE_HINT}
            autoComplete="new-password"
            error={errors.newPassphrase?.message}
            {...register("newPassphrase")}
          />
          <PassphraseField
            id="recovery-codes-confirm-passphrase"
            label={RECOVERY_CODE_REDEEM_CONTENT.confirmPassphraseLabel}
            placeholder={RECOVERY_CODE_REDEEM_CONTENT.confirmPassphrasePlaceholder}
            autoComplete="new-password"
            error={errors.confirmPassphrase?.message}
            {...register("confirmPassphrase")}
          />
          <p className="text-meta text-muted">{RECOVERY_CODE_REDEEM_CONTENT.note}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? RECOVERY_CODE_REDEEM_CONTENT.submitPendingLabel
                : RECOVERY_CODE_REDEEM_CONTENT.submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
