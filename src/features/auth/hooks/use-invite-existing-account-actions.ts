"use client";

import { useState } from "react";
import type { InvitationRedemptionData } from "../types";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestInvitationRedeem } from "../utils/request-invitation-redeem";

type PendingAction = "accept" | "decline" | null;

export function useInviteExistingAccountActions(params: {
  token: string;
  activationCode: string;
  onAccepted: (result: InvitationRedemptionData) => void;
  onDeclined: (result: InvitationRedemptionData) => void;
}) {
  const { token, activationCode, onAccepted, onDeclined } = params;
  const [pending, setPending] = useState<PendingAction>(null);
  const [error, setError] = useState<string | null>(null);

  async function accept(): Promise<void> {
    if (pending) return;
    setPending("accept");
    setError(null);

    const result = await requestInvitationRedeem({
      token,
      activationCode,
      accept: true,
    });
    if (result.ok) {
      onAccepted(result.data);
      return;
    }

    setError(formatApiErrorNotice(result.error));
    setPending(null);
  }

  async function decline(): Promise<void> {
    if (pending) return;
    setPending("decline");
    setError(null);

    const result = await requestInvitationRedeem({
      token,
      activationCode,
      accept: false,
    });
    if (result.ok) {
      onDeclined(result.data);
      return;
    }

    setError(formatApiErrorNotice(result.error));
    setPending(null);
  }

  return { pending, error, accept, decline };
}
