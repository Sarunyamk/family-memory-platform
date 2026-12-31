"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { RECOVERY_CODES_CONTENT } from "../constants/recovery-codes-content";
import type {
  AccountRecoveryCodesStatus,
  IssuedRecoveryCodesData,
  RecoveryCodesErrorNotice,
} from "../types";
import { requestIssueOwnRecoveryCodes } from "../utils/request-issue-own-recovery-codes";
import { resolveIssueRecoveryCodesError } from "../utils/resolve-issue-recovery-codes-error";
import { resolveIssuedRecoveryCodes } from "../utils/resolve-issued-recovery-codes";

export function useAccountRecoveryCodes(params: {
  initialStatus: AccountRecoveryCodesStatus;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { initialStatus, triggerRef, containerRef, cancelRef } = params;
  const [status, setStatus] = useState<AccountRecoveryCodesStatus>(initialStatus);
  const [issued, setIssued] = useState<IssuedRecoveryCodesData | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorNotice, setErrorNotice] = useState<RecoveryCodesErrorNotice | null>(null);
  const busy = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(): void {
    setErrorNotice(null);
    setConfirming(true);
  }

  function closeConfirm(): void {
    setConfirming(false);
  }

  function dismissIssued(): void {
    setIssued(null);
    triggerRef.current?.focus();
  }

  async function confirmIssue(): Promise<void> {
    if (pending || !confirming) return;
    setPending(true);
    setErrorNotice(null);
    const envelope = await requestIssueOwnRecoveryCodes(globalThis.crypto.randomUUID());
    setPending(false);
    setConfirming(false);
    if (!envelope.ok) {
      setErrorNotice(resolveIssueRecoveryCodesError(envelope.error));
      return;
    }
    const resolved = resolveIssuedRecoveryCodes(envelope.data);
    if (!resolved) {
      setIssued(null);
      setStatus({
        activeCount: envelope.data.count,
        latestBatchCreatedAt: envelope.data.createdAt,
      });
      setErrorNotice({
        kind: "error",
        title: RECOVERY_CODES_CONTENT.issueErrorTitle,
        message: RECOVERY_CODES_CONTENT.replayMissingCodesMessage,
      });
      return;
    }
    setIssued(resolved);
    setStatus({ activeCount: resolved.count, latestBatchCreatedAt: resolved.createdAt });
  }

  return {
    status,
    issued,
    confirming,
    busy,
    errorNotice,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmIssue,
    dismissIssued,
  };
}
