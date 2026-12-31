"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { ISSUED_RECOVERY_CONTENT } from "../constants/recovery-content";
import type { IssuedRecoveryData } from "../types";
import { buildRecoveryHref } from "../utils/build-recovery-href";

/** Displays one-time recovery link/code from memory only. */
export function IssuedRecoveryNotice({
  issued,
  onDismiss,
}: {
  issued: IssuedRecoveryData;
  onDismiss: () => void;
}) {
  const recoveryHref = buildRecoveryHref(issued.linkToken);
  return (
    <Card className="border-warning/50">
      <CardHeader>
        <CardTitle as="h2">{ISSUED_RECOVERY_CONTENT.title}</CardTitle>
        <CardDescription>{ISSUED_RECOVERY_CONTENT.onceNote}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="break-all text-meta text-ink-2">
          {`${ISSUED_RECOVERY_CONTENT.usernamePrefix}${issued.username}`}
        </p>
        <dl className="grid gap-2 text-meta">
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ISSUED_RECOVERY_CONTENT.linkLabel}</dt>
            <dd>
              <code className="block break-all rounded-md border border-border bg-background/60 px-3 py-2 text-meta text-foreground">
                {recoveryHref}
              </code>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ISSUED_RECOVERY_CONTENT.codeLabel}</dt>
            <dd>
              <code className="inline-block rounded-md border border-border bg-background/60 px-3 py-2 text-label font-semibold tracking-widest text-foreground">
                {issued.activationCode}
              </code>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium text-muted">{ISSUED_RECOVERY_CONTENT.expiresLabel}</dt>
            <dd className="text-ink-2">{formatBangkokDateTime(issued.expiresAt)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={onDismiss}>
            {ISSUED_RECOVERY_CONTENT.dismissLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
