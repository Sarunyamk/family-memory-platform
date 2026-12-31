"use client";

import { useEffect, useRef, useState } from "react";
import type { RecoveryCodeRedeemData } from "../types";
import { RecoveryCodeRedeemForm } from "./recovery-code-redeem-form";
import { RecoveryCodeRedeemSuccessCard } from "./recovery-code-redeem-success-card";

/**
 * Public self-service recovery flow using a user-held recovery code. Plaintext
 * codes exist only in client memory after a successful POST; no session is minted.
 */
export function RecoveryCodeRedeemFlow() {
  const [issued, setIssued] = useState<RecoveryCodeRedeemData | null>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [issued]);

  return issued ? (
    <div
      ref={successRef}
      id="recovery-code-redeem-success"
      tabIndex={-1}
      className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <RecoveryCodeRedeemSuccessCard issued={issued} />
    </div>
  ) : (
    <RecoveryCodeRedeemForm onSuccess={(data) => setIssued(data)} />
  );
}
