"use client";

import { useState } from "react";
import { clearRecoveryTokenFromUrl } from "../utils/clear-recovery-token-from-url";
import { RecoveryRedeemForm } from "./recovery-redeem-form";
import { RecoveryRedeemSuccessCard } from "./recovery-redeem-success-card";

/**
 * Public recovery flow. The server page decides whether to render this form
 * when a token is present; the client reads the token from the URL on submit
 * so it is never serialized into the page HTML/RSC payload. After a successful
 * reset the token is removed from the address bar via replaceState.
 */
export function RecoveryRedeemFlow() {
  const [recovered, setRecovered] = useState(false);

  function handleSuccess(): void {
    setRecovered(true);
    clearRecoveryTokenFromUrl();
  }

  return recovered ? (
    <RecoveryRedeemSuccessCard />
  ) : (
    <RecoveryRedeemForm onSuccess={handleSuccess} />
  );
}
