"use client";

import { useState } from "react";
import type { InvitationRedemptionData } from "../types";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestInvitationRedeem } from "../utils/request-invitation-redeem";

export function useInviteDecline(params: {
  token: string;
  activationCode: string;
  onDeclined: (result: InvitationRedemptionData) => void;
}) {
  const { token, activationCode, onDeclined } = params;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decline(): Promise<void> {
    if (pending) return;
    setPending(true);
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
    setPending(false);
  }

  return { pending, error, decline };
}
