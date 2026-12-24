"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { INVITE_CONTENT } from "../constants/invite-content";
import { useInviteExistingAccountActions } from "../hooks/use-invite-existing-account-actions";
import type { InvitationRedemptionData } from "../types";
import { buildInviteHref } from "../utils/build-invite-href";
import { buildLoginHref } from "../utils/build-login-href";
import { AuthErrorSummary } from "./auth-error-summary";

export type InviteExistingAccountActionsProps = {
  token: string;
  activationCode: string;
  viewerUsername: string | null;
  onAccepted: (result: InvitationRedemptionData) => void;
  onDeclined: (result: InvitationRedemptionData) => void;
};

export function InviteExistingAccountActions({
  token,
  activationCode,
  viewerUsername,
  onAccepted,
  onDeclined,
}: InviteExistingAccountActionsProps) {
  const { pending, error, accept, decline } = useInviteExistingAccountActions({
    token,
    activationCode,
    onAccepted,
    onDeclined,
  });

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-background/60 p-4">
      <p className="text-label font-semibold text-foreground">{INVITE_CONTENT.existing.title}</p>
      {viewerUsername ? (
        <div className="flex flex-col gap-3">
          <p className="text-body text-foreground">
            {INVITE_CONTENT.existing.signedInDescription}{" "}
            <span className="font-semibold">{viewerUsername}</span>
          </p>
          <p className="text-meta text-ink-2">{INVITE_CONTENT.existing.signedInHint}</p>
          {error ? (
            <AuthErrorSummary title={INVITE_CONTENT.existing.errorTitle} message={error} />
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button type="button" disabled={pending !== null} onClick={accept}>
              {pending === "accept"
                ? INVITE_CONTENT.existing.acceptPendingLabel
                : INVITE_CONTENT.existing.acceptLabel}
            </Button>
            <Button type="button" variant="secondary" disabled={pending !== null} onClick={decline}>
              {pending === "decline"
                ? INVITE_CONTENT.existing.declinePendingLabel
                : INVITE_CONTENT.existing.declineLabel}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-body text-foreground">
            {INVITE_CONTENT.existing.signedOutDescription}
          </p>
          <p className="text-meta text-ink-2">{INVITE_CONTENT.existing.signedOutHint}</p>
          <div>
            <ButtonLink href={buildLoginHref(buildInviteHref(token))}>
              {INVITE_CONTENT.existing.loginToAcceptLabel}
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}
