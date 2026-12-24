"use client";

import { Button } from "@/components/ui/button";
import { INVITE_CONTENT } from "../constants/invite-content";
import type { InvitationInspectionData, InvitationRedemptionData } from "../types";
import { InviteDetailsCard } from "./invite-details-card";
import { InviteExistingAccountActions } from "./invite-existing-account-actions";
import { InviteNewAccountForm } from "./invite-new-account-form";

export type InviteDetailsSectionProps = {
  token: string;
  activationCode: string;
  inspection: InvitationInspectionData;
  viewerUsername: string | null;
  onAccepted: (result: InvitationRedemptionData) => void;
  onDeclined: (result: InvitationRedemptionData) => void;
  onStartOver: () => void;
};

export function InviteDetailsSection({
  token,
  activationCode,
  inspection,
  viewerUsername,
  onAccepted,
  onDeclined,
  onStartOver,
}: InviteDetailsSectionProps) {
  return (
    <div className="flex flex-col gap-3">
      <InviteDetailsCard inspection={inspection}>
        {inspection.accountMode === "existing" ? (
          <InviteExistingAccountActions
            token={token}
            activationCode={activationCode}
            viewerUsername={viewerUsername}
            onAccepted={onAccepted}
            onDeclined={onDeclined}
          />
        ) : (
          <InviteNewAccountForm
            token={token}
            activationCode={activationCode}
            onAccepted={onAccepted}
            onDeclined={onDeclined}
          />
        )}
      </InviteDetailsCard>
      <div className="flex justify-center">
        <Button type="button" variant="ghost" onClick={onStartOver}>
          {INVITE_CONTENT.details.startOverLabel}
        </Button>
      </div>
    </div>
  );
}
