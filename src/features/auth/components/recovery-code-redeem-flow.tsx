"use client";

import { useState } from "react";
import type { RecoveryCodeRedeemData } from "../types";
import { RecoveryCodeRedeemForm } from "./recovery-code-redeem-form";
import { RecoveryCodeRedeemSuccessCard } from "./recovery-code-redeem-success-card";

/**
 * Public self-service recovery flow using a user-held recovery code. Plaintext
 * codes exist only in client memory after a successful POST; no session is minted.
 */
export function RecoveryCodeRedeemFlow() {
  const [issued, setIssued] = useState<RecoveryCodeRedeemData | null>(null);
  return issued ? (
    <RecoveryCodeRedeemSuccessCard issued={issued} />
  ) : (
    <RecoveryCodeRedeemForm onSuccess={(data) => setIssued(data)} />
  );
}
