"use client";

import { useInviteFlow } from "../hooks/use-invite-flow";
import { InviteAcceptedCard } from "./invite-accepted-card";
import { InviteDeclinedCard } from "./invite-declined-card";
import { InviteDetailsSection } from "./invite-details-section";
import { InviteInspectForm } from "./invite-inspect-form";

export type InviteFlowProps = {
  initialToken: string | null;
  viewerUsername: string | null;
};

export function InviteFlow({ initialToken, viewerUsername }: InviteFlowProps) {
  const { stage, handleInspected, handleAccepted, handleDeclined, startOver } = useInviteFlow();

  return (
    <div className="flex flex-col gap-5">
      {stage.kind === "inspect" ? (
        <InviteInspectForm initialToken={initialToken} onInspected={handleInspected} />
      ) : null}
      {stage.kind === "details" ? (
        <InviteDetailsSection
          token={stage.token}
          activationCode={stage.activationCode}
          inspection={stage.inspection}
          viewerUsername={viewerUsername}
          onAccepted={handleAccepted}
          onDeclined={handleDeclined}
          onStartOver={startOver}
        />
      ) : null}
      {stage.kind === "accepted" ? <InviteAcceptedCard result={stage.result} /> : null}
      {stage.kind === "declined" ? <InviteDeclinedCard result={stage.result} /> : null}
    </div>
  );
}
