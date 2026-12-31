"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CHANGE_PASSWORD_CONTENT } from "../constants/change-password-content";
import { PASSPHRASE_HINT } from "../constants/passphrase-content";
import { useChangePasswordForm } from "../hooks/use-change-password-form";
import { AuthErrorSummary } from "./auth-error-summary";
import { PassphraseField } from "./passphrase-field";

/** Account passphrase change form backed by the Better Auth auth boundary. */
export function ChangePasswordCard() {
  const { register, errors, isSubmitting, submitError, successMessage, submit } =
    useChangePasswordForm();
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{CHANGE_PASSWORD_CONTENT.title}</CardTitle>
        <CardDescription>{CHANGE_PASSWORD_CONTENT.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {successMessage ? (
            <p
              role="status"
              className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
            >
              {successMessage}
            </p>
          ) : null}
          {submitError ? (
            <AuthErrorSummary title={CHANGE_PASSWORD_CONTENT.errorTitle} message={submitError} />
          ) : null}
          <PassphraseField
            id="change-password-current"
            label={CHANGE_PASSWORD_CONTENT.currentPassphraseLabel}
            placeholder={CHANGE_PASSWORD_CONTENT.currentPassphrasePlaceholder}
            autoComplete="current-password"
            error={errors.currentPassphrase?.message}
            {...register("currentPassphrase")}
          />
          <PassphraseField
            id="change-password-new"
            label={CHANGE_PASSWORD_CONTENT.newPassphraseLabel}
            placeholder={CHANGE_PASSWORD_CONTENT.newPassphrasePlaceholder}
            hint={PASSPHRASE_HINT}
            autoComplete="new-password"
            error={errors.newPassphrase?.message}
            {...register("newPassphrase")}
          />
          <PassphraseField
            id="change-password-confirm"
            label={CHANGE_PASSWORD_CONTENT.confirmPassphraseLabel}
            placeholder={CHANGE_PASSWORD_CONTENT.confirmPassphrasePlaceholder}
            autoComplete="new-password"
            error={errors.confirmPassphrase?.message}
            {...register("confirmPassphrase")}
          />
          <p className="text-meta text-muted">{CHANGE_PASSWORD_CONTENT.note}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? CHANGE_PASSWORD_CONTENT.submitPendingLabel
                : CHANGE_PASSWORD_CONTENT.submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
