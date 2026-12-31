"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ACCOUNT_SESSIONS_CONTENT } from "../constants/account-sessions-content";
import { useAccountSessions } from "../hooks/use-account-sessions";
import { AccountSessionItem } from "./account-session-item";

/** Lists the signed-in user's active sessions and allows revoking other ones. */
export function AccountSessionsCard() {
  const sessions = useAccountSessions();
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ACCOUNT_SESSIONS_CONTENT.title}</CardTitle>
        <CardDescription>{ACCOUNT_SESSIONS_CONTENT.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {sessions.loading ? (
          <p role="status" className="text-meta text-muted">
            {ACCOUNT_SESSIONS_CONTENT.loadingLabel}
          </p>
        ) : null}
        {sessions.loadError ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-2 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{ACCOUNT_SESSIONS_CONTENT.loadErrorTitle}</p>
            <p>{sessions.loadError}</p>
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  void sessions.load();
                }}
              >
                {ACCOUNT_SESSIONS_CONTENT.retryLabel}
              </Button>
            </div>
          </div>
        ) : null}
        {sessions.notice ? (
          <p
            role="status"
            className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
          >
            {sessions.notice}
          </p>
        ) : null}
        {sessions.revokeError ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{ACCOUNT_SESSIONS_CONTENT.revokeErrorTitle}</p>
            <p>{sessions.revokeError}</p>
          </div>
        ) : null}
        {!sessions.loading && !sessions.loadError ? (
          sessions.sessions.length === 0 ? (
            <EmptyState
              title={ACCOUNT_SESSIONS_CONTENT.emptyTitle}
              description={ACCOUNT_SESSIONS_CONTENT.emptyDescription}
            />
          ) : (
            <ul aria-label={ACCOUNT_SESSIONS_CONTENT.listAriaLabel} className="flex flex-col gap-3">
              {sessions.sessions.map((session) => (
                <li key={session.id}>
                  <AccountSessionItem session={session} onRevoke={sessions.revoke} />
                </li>
              ))}
            </ul>
          )
        ) : null}
      </CardContent>
    </Card>
  );
}
