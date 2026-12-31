"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { ACCOUNT_SESSIONS_CONTENT } from "../constants/account-sessions-content";
import { useAccountSessionRevoke } from "../hooks/use-account-session-revoke";
import type { AccountSessionView } from "../types";

export function AccountSessionItem({
  session,
  onRevoke,
}: {
  session: AccountSessionView;
  onRevoke: (sessionId: string) => Promise<ApiEnvelope<null>>;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const revoke = useAccountSessionRevoke({
    sessionId: session.id,
    onRevoke,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const confirmTitleId = `account-session-revoke-title-${session.id}`;
  const heading = session.current
    ? ACCOUNT_SESSIONS_CONTENT.currentSessionHeading
    : ACCOUNT_SESSIONS_CONTENT.otherSessionHeading;
  const lastUsedLabel = session.lastUsedAt
    ? formatBangkokDateTime(session.lastUsedAt)
    : ACCOUNT_SESSIONS_CONTENT.lastUsedUnknown;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-serif text-label font-semibold text-foreground">{heading}</h3>
        <div className="flex flex-wrap gap-2">
          {session.current ? (
            <Badge tone="primary">{ACCOUNT_SESSIONS_CONTENT.currentBadge}</Badge>
          ) : null}
          <Badge tone={session.rememberDevice ? "accent" : "neutral"}>
            {session.rememberDevice
              ? ACCOUNT_SESSIONS_CONTENT.rememberedBadge
              : ACCOUNT_SESSIONS_CONTENT.notRememberedBadge}
          </Badge>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-muted">{ACCOUNT_SESSIONS_CONTENT.signedInAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(session.createdAt)}</dd>
        <dt className="font-medium text-muted">{ACCOUNT_SESSIONS_CONTENT.lastUsedAtLabel}</dt>
        <dd className="text-ink-2">{lastUsedLabel}</dd>
        <dt className="font-medium text-muted">{ACCOUNT_SESSIONS_CONTENT.expiresAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(session.expiresAt)}</dd>
      </dl>
      {session.current ? (
        <p className="text-meta text-muted">{ACCOUNT_SESSIONS_CONTENT.currentNote}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={triggerRef}
              type="button"
              variant="secondary"
              disabled={revoke.pending}
              onClick={revoke.openConfirm}
            >
              {ACCOUNT_SESSIONS_CONTENT.revokeTriggerLabel}
            </Button>
          </div>
          {revoke.confirming ? (
            <div
              ref={confirmRef}
              role="alertdialog"
              aria-labelledby={confirmTitleId}
              className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
              onKeyDown={revoke.confirmDialogKeyDown}
            >
              <div className="flex flex-col gap-1">
                <p
                  id={confirmTitleId}
                  className="font-serif text-label font-semibold text-foreground"
                >
                  {ACCOUNT_SESSIONS_CONTENT.confirmTitle}
                </p>
                <p className="text-meta text-ink-2">
                  {ACCOUNT_SESSIONS_CONTENT.confirmDescription}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="danger"
                  disabled={revoke.isRevoking}
                  onClick={() => {
                    void revoke.confirmRevoke();
                  }}
                >
                  {revoke.isRevoking
                    ? ACCOUNT_SESSIONS_CONTENT.confirmWorkingLabel
                    : ACCOUNT_SESSIONS_CONTENT.confirmActionLabel}
                </Button>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="secondary"
                  disabled={revoke.isRevoking}
                  onClick={revoke.closeConfirm}
                >
                  {ACCOUNT_SESSIONS_CONTENT.confirmDismissLabel}
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </article>
  );
}
