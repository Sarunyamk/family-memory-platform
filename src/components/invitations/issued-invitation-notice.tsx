"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ISSUED_INVITATION_CONTENT } from "@/lib/constants/invitations";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { buildIssuedInviteUrl } from "@/lib/invitations/build-issued-invite-url";
import type { IssuedInvitationData } from "@/lib/invitations/issued-invitation-data";

/** Displays one-time invitation link/activation code from memory only. */
export function IssuedInvitationNotice({
  issued,
  onDismiss,
}: {
  issued: IssuedInvitationData;
  onDismiss: () => void;
}) {
  const inviteUrl = buildIssuedInviteUrl(issued.linkToken);
  return (
    <Card className="border-warning/50">
      <CardHeader>
        <CardTitle as="h2">{ISSUED_INVITATION_CONTENT.title}</CardTitle>
        <CardDescription>{ISSUED_INVITATION_CONTENT.onceNote}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid gap-2 text-meta">
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ISSUED_INVITATION_CONTENT.linkLabel}</dt>
            <dd>
              <code className="block break-all rounded-md border border-border bg-background/60 px-3 py-2 text-meta text-foreground">
                {inviteUrl}
              </code>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ISSUED_INVITATION_CONTENT.codeLabel}</dt>
            <dd>
              <code className="inline-block rounded-md border border-border bg-background/60 px-3 py-2 text-label font-semibold tracking-widest text-foreground">
                {issued.activationCode}
              </code>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ISSUED_INVITATION_CONTENT.expiresLabel}</dt>
            <dd className="text-ink-2">{formatBangkokDateTime(issued.expiresAt)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={onDismiss}>
            {ISSUED_INVITATION_CONTENT.dismissLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
