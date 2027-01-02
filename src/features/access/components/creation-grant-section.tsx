"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/text-field";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCESS_CONTENT } from "../constants/access-content";
import type { AccessCreationGrant, IssuedCreationGrantResult } from "../types";
import { requestIssueCreationGrant } from "../utils/request-issue-creation-grant";
import { CreationGrantItem } from "./creation-grant-item";

const usernamePattern = new RegExp(
  `^[a-zA-Z0-9_.]{${AUTH_POLICY.usernameMinLength},${AUTH_POLICY.usernameMaxLength}}$`,
);

export function CreationGrantSection({
  familyId,
  initialGrants,
}: {
  familyId: string;
  initialGrants: readonly AccessCreationGrant[];
}) {
  const [grants, setGrants] = useState<AccessCreationGrant[]>([...initialGrants]);
  const [username, setUsername] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function executeIssue(trimmed: string): Promise<void> {
    setFieldError(null);
    setPending(true);
    const envelope = await requestIssueCreationGrant({
      familyId,
      username: trimmed,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPending(false);
    setErrorMessage(envelope.ok ? null : formatApiErrorNotice(envelope.error));
    setGrants((current) => {
      const created: IssuedCreationGrantResult | null = envelope.ok ? envelope.data : null;
      return created
        ? [
            {
              grantId: created.grantId,
              issuedToUserId: created.issuedToUserId,
              issuedToUsername: trimmed,
              status: created.status,
              createdAt: created.createdAt,
              consumedAt: null,
              revokedAt: null,
            },
            ...current,
          ]
        : current;
    });
    setUsername(envelope.ok ? "" : trimmed);
    setSuccessMessage(
      envelope.ok
        ? `${ACCESS_CONTENT.creationGrantIssueSuccessPrefix}${trimmed}${ACCESS_CONTENT.creationGrantIssueSuccessSuffix}`
        : null,
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = username.trim();
    setErrorMessage(null);
    setSuccessMessage(null);
    const validationError = !trimmed
      ? ACCESS_CONTENT.creationGrantValidation.usernameRequired
      : !usernamePattern.test(trimmed)
        ? ACCESS_CONTENT.creationGrantValidation.usernameInvalid
        : null;
    setFieldError(validationError);
    await (pending || validationError ? Promise.resolve() : executeIssue(trimmed));
  }

  function handleRevoked(grantId: string, recipientLabel: string): void {
    setGrants((current) =>
      current.map((grant) =>
        grant.grantId === grantId
          ? {
              ...grant,
              status: "revoked",
              revokedAt: new Date().toISOString(),
            }
          : grant,
      ),
    );
    setErrorMessage(null);
    setSuccessMessage(
      `${ACCESS_CONTENT.creationGrantRevokeSuccessPrefix}${recipientLabel}${ACCESS_CONTENT.creationGrantRevokeSuccessSuffix}`,
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ACCESS_CONTENT.creationGrantSectionTitle}</CardTitle>
        <CardDescription>{ACCESS_CONTENT.creationGrantSectionDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            void submit(event);
          }}
        >
          {successMessage ? (
            <p
              role="status"
              className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
            >
              {successMessage}
            </p>
          ) : null}
          {errorMessage ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{ACCESS_CONTENT.creationGrantIssueErrorTitle}</p>
              <p>{errorMessage}</p>
            </div>
          ) : null}
          <TextField
            id="creation-grant-username"
            label={ACCESS_CONTENT.creationGrantUsernameLabel}
            placeholder={ACCESS_CONTENT.creationGrantUsernamePlaceholder}
            hint={ACCESS_CONTENT.creationGrantUsernameHint}
            error={fieldError ?? undefined}
            value={username}
            maxLength={AUTH_POLICY.usernameMaxLength}
            autoComplete="off"
            spellCheck={false}
            disabled={pending}
            onChange={(event) => {
              setUsername(event.target.value);
              setFieldError(null);
            }}
          />
          <div>
            <Button type="submit" disabled={pending}>
              {pending
                ? ACCESS_CONTENT.creationGrantIssuePendingLabel
                : ACCESS_CONTENT.creationGrantIssueLabel}
            </Button>
          </div>
        </form>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-serif text-h3 font-semibold text-foreground">
              {ACCESS_CONTENT.creationGrantListTitle}
            </h3>
            <p className="text-meta text-ink-2">{ACCESS_CONTENT.creationGrantListDescription}</p>
          </div>
          {grants.length === 0 ? (
            <EmptyState
              title={ACCESS_CONTENT.creationGrantListEmptyTitle}
              description={ACCESS_CONTENT.creationGrantListEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {grants.map((grant) => (
                <li key={grant.grantId}>
                  <CreationGrantItem familyId={familyId} grant={grant} onRevoked={handleRevoked} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
