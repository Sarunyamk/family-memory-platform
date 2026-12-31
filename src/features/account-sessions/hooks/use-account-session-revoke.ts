"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import type { ApiEnvelope } from "@/lib/api/api-envelope";

export function useAccountSessionRevoke(params: {
  sessionId: string;
  onRevoke: (sessionId: string) => Promise<ApiEnvelope<null>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { sessionId, onRevoke, triggerRef, containerRef, cancelRef } = params;
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const isRevoking = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isRevoking,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(): void {
    setConfirming(true);
  }

  function closeConfirm(): void {
    setConfirming(false);
  }

  async function confirmRevoke(): Promise<void> {
    if (pending) return;
    setPending(true);
    await onRevoke(sessionId);
    setPending(false);
    setConfirming(false);
  }

  return {
    confirming,
    pending,
    isRevoking,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmRevoke,
  };
}
