"use client";

import { useState } from "react";
import type { InvitationRedemptionData, InviteFlowStage, InviteInspectionPayload } from "../types";

/** Stage machine for the public invite flow: inspect -> details -> result. */
export function useInviteFlow() {
  const [stage, setStage] = useState<InviteFlowStage>({ kind: "inspect" });

  function handleInspected(payload: InviteInspectionPayload): void {
    setStage({ kind: "details", ...payload });
  }

  function handleAccepted(result: InvitationRedemptionData): void {
    setStage({ kind: "accepted", result });
  }

  function handleDeclined(result: InvitationRedemptionData): void {
    setStage({ kind: "declined", result });
  }

  function startOver(): void {
    setStage({ kind: "inspect" });
  }

  return { stage, handleInspected, handleAccepted, handleDeclined, startOver };
}
