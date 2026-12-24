"use client";

import { Button } from "@/components/ui/button";
import { INVITE_CONTENT } from "../constants/invite-content";
import { useInviteDecline } from "../hooks/use-invite-decline";
import type { InvitationRedemptionData } from "../types";

export type InviteDeclineButtonProps = {
  token: string;
  activationCode: string;
  onDeclined: (result: InvitationRedemptionData) => void;
};

export function InviteDeclineButton({
  token,
  activationCode,
  onDeclined,
}: InviteDeclineButtonProps) {
  const { pending, error, decline } = useInviteDecline({
    token,
    activationCode,
    onDeclined,
  });

  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" variant="ghost" disabled={pending} onClick={decline}>
        {pending
          ? INVITE_CONTENT.newAccount.declinePendingLabel
          : INVITE_CONTENT.newAccount.declineLabel}
      </Button>
      {error ? (
        <p role="alert" className="text-meta font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
