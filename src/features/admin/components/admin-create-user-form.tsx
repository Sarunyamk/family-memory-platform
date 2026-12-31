"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import { useAdminCreateUserForm } from "../hooks/use-admin-create-user-form";
import type { CreatePendingUserResult } from "../types";

export function AdminCreateUserForm({
  onCreate,
}: {
  onCreate: (username: string) => Promise<ApiEnvelope<CreatePendingUserResult>>;
}) {
  const form = useAdminCreateUserForm({ onCreate });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_ACCOUNTS_CONTENT.createUserTitle}</CardTitle>
        <CardDescription>{ADMIN_ACCOUNTS_CONTENT.createUserDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          {form.successMessage ? (
            <p
              role="status"
              className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
            >
              {form.successMessage}
            </p>
          ) : null}
          {form.submitError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{ADMIN_ACCOUNTS_CONTENT.createUserErrorTitle}</p>
              <p>{form.submitError}</p>
            </div>
          ) : null}
          <TextField
            id="admin-create-username"
            label={ADMIN_ACCOUNTS_CONTENT.usernameLabel}
            placeholder={ADMIN_ACCOUNTS_CONTENT.usernamePlaceholder}
            hint={ADMIN_ACCOUNTS_CONTENT.usernameHint}
            error={form.errors.username?.message}
            autoComplete="off"
            spellCheck={false}
            disabled={form.isSubmitting}
            {...form.register("username")}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting
                ? ADMIN_ACCOUNTS_CONTENT.createUserSubmittingLabel
                : ADMIN_ACCOUNTS_CONTENT.createUserSubmitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
