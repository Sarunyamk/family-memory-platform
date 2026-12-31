"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RECOVERY_CODE_BATCH_COPY } from "@/lib/constants/recovery-codes";

type CopyState = "idle" | "copied" | "error";

/** Shared ten-code batch list with monospace codes and clipboard copy-all feedback. */
export function RecoveryCodeBatchList({ codes }: { codes: readonly string[] }) {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  async function copyAll(): Promise<void> {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ol
        aria-label={RECOVERY_CODE_BATCH_COPY.listAriaLabel}
        className="grid list-none gap-2 p-0 sm:grid-cols-2"
      >
        {codes.map((code, index) => (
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
      {copyState === "copied" ? (
        <p role="status" className="our-notice-reveal text-meta font-medium text-success">
          {RECOVERY_CODE_BATCH_COPY.copyAllSuccessLabel}
        </p>
      ) : null}
      {copyState === "error" ? (
        <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
          {RECOVERY_CODE_BATCH_COPY.copyAllErrorLabel}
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
          {RECOVERY_CODE_BATCH_COPY.copyAllLabel}
        </Button>
      </div>
    </div>
  );
}
