"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { DeleteCapabilityOverrideResult } from "../types";

export function useDeleteCapabilityOverride(params: {
  overrideId: string;
  authorizationRevision: number;
  onDelete: (
    overrideId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DeleteCapabilityOverrideResult>>;
  onDeleted: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const {
    overrideId,
    authorizationRevision,
    onDelete,
    onDeleted,
    triggerRef,
    containerRef,
    cancelRef,
  } = params;
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const isDeleting = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isDeleting,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(): void {
    setErrorMessage(null);
    setConflict(false);
    setConfirming(true);
  }

  function closeConfirm(): void {
    setConfirming(false);
  }

  async function confirmDelete(): Promise<void> {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setConflict(false);
    const envelope = await onDelete(overrideId, authorizationRevision);
    setPending(false);
    setConfirming(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    onDeleted();
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    confirming,
    pending,
    isDeleting,
    errorMessage,
    conflict,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmDelete,
    reloadLatest,
  };
}
