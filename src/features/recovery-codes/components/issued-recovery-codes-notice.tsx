"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { RECOVERY_CODES_CONTENT } from "../constants/recovery-codes-content";
import type { IssuedRecoveryCodesData } from "../types";

type CopyState = "idle" | "copied" | "error";

/** Displays the one-time plaintext batch from memory only; dismissing drops it from state. */
export function IssuedRecoveryCodesNotice({
  issued,
  onDismiss,
}: {
  issued: IssuedRecoveryCodesData;
  onDismiss: () => void;
}) {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  async function copyAll(): Promise<void> {
    try {
      await navigator.clipboard.writeText(issued.recoveryCodes.join("\n"));
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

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
        <ol
          aria-label={RECOVERY_CODES_CONTENT.issuedListAriaLabel}
          className="grid list-none gap-2 p-0 sm:grid-cols-2"
        >
          {issued.recoveryCodes.map((code, index) => (
            <li
              key={code}
              className="flex min-w-0 items-center gap-3 rounded-md border border-border bg-background/60 px-3 py-2"
            >
              <span className="w-6 shrink-0 text-meta text-muted">{`${index + 1}.`}</span>
              <code className="break-all font-mono text-label font-semibold tracking-wide text-foreground">
                {code}
              </code>
            </li>
          ))}
        </ol>
        <p className="text-meta text-ink-2">{RECOVERY_CODES_CONTENT.issuedUsageNote}</p>
        {copyState === "copied" ? (
          <p role="status" className="our-notice-reveal text-meta font-medium text-success">
            {RECOVERY_CODES_CONTENT.copyAllSuccessLabel}
          </p>
        ) : null}
        {copyState === "error" ? (
          <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
            {RECOVERY_CODES_CONTENT.copyAllErrorLabel}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void copyAll();
            }}
          >
            {RECOVERY_CODES_CONTENT.copyAllLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={onDismiss}>
            {RECOVERY_CODES_CONTENT.issuedDismissLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
