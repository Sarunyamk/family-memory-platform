"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import type { IssuedInvitationData } from "../types";
import { buildAdminInviteUrl } from "../utils/build-admin-invite-url";
import { formatAdminDateTime } from "../utils/format-admin-date-time";

export function IssuedInvitationNotice({
  issued,
  onDismiss,
}: {
  issued: IssuedInvitationData;
  onDismiss: () => void;
}) {
  const inviteUrl = buildAdminInviteUrl(issued.linkToken);
  return (
    <Card className="border-warning/50">
      <CardHeader>
        <CardTitle as="h2">{ADMIN_ACCOUNTS_CONTENT.issuedTitle}</CardTitle>
        <CardDescription>{ADMIN_ACCOUNTS_CONTENT.issuedOnceNote}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid gap-2 text-meta">
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ADMIN_ACCOUNTS_CONTENT.issuedLinkLabel}</dt>
            <dd>
              <code className="block break-all rounded-md border border-border bg-background/60 px-3 py-2 text-meta text-foreground">
                {inviteUrl}
              </code>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ADMIN_ACCOUNTS_CONTENT.issuedCodeLabel}</dt>
            <dd>
              <code className="inline-block rounded-md border border-border bg-background/60 px-3 py-2 text-label font-semibold tracking-widest text-foreground">
                {issued.activationCode}
              </code>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ADMIN_ACCOUNTS_CONTENT.issuedExpiresLabel}</dt>
            <dd className="text-ink-2">{formatAdminDateTime(issued.expiresAt)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={onDismiss}>
            {ADMIN_ACCOUNTS_CONTENT.issuedDismissLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
