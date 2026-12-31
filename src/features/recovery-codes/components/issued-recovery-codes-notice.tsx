"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RecoveryCodeBatchList } from "@/components/recovery-codes/recovery-code-batch-list";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { RECOVERY_CODES_CONTENT } from "../constants/recovery-codes-content";
import type { IssuedRecoveryCodesData } from "../types";

/** Displays the one-time plaintext batch from memory only; dismissing drops it from state. */
export function IssuedRecoveryCodesNotice({
  issued,
  onDismiss,
}: {
  issued: IssuedRecoveryCodesData;
  onDismiss: () => void;
}) {
  return (
    <Card className="border-warning/50">
      <CardHeader>
        <CardTitle as="h2">{RECOVERY_CODES_CONTENT.issuedTitle}</CardTitle>
        <CardDescription>{RECOVERY_CODES_CONTENT.issuedOnceNote}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-meta text-muted">
          {`${RECOVERY_CODES_CONTENT.issuedCreatedAtLabel}${formatBangkokDateTime(issued.createdAt)}`}
        </p>
        <RecoveryCodeBatchList codes={issued.recoveryCodes} />
        <p className="text-meta text-ink-2">{RECOVERY_CODES_CONTENT.issuedUsageNote}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" onClick={onDismiss}>
            {RECOVERY_CODES_CONTENT.issuedDismissLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
