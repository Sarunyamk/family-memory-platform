"use client";

import { useRouter } from "next/navigation";
import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestLeaveGroup } from "../utils/request-leave-group";

export function useGroupLeaveControl(params: {
  familyId: string;
  groupId: string;
  groupRevision: number;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { familyId, groupId, groupRevision, triggerRef, containerRef, cancelRef } = params;
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const isLeaving = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isLeaving,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(): void {
    setErrorMessage(null);
    setConfirming(true);
  }

  function closeConfirm(): void {
    setConfirming(false);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  async function leaveGroup(): Promise<void> {
    if (pending || conflict) return;
    setPending(true);
    setErrorMessage(null);
    const envelope = await requestLeaveGroup({
      familyId,
      groupId,
      expectedGroupRevision: groupRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPending(false);
    if (!envelope.ok) {
      setConfirming(false);
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    router.push(`/families/${encodeURIComponent(familyId)}/groups`);
  }

  return {
    confirming,
    pending,
    isLeaving,
    errorMessage,
    conflict,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    reloadLatest,
    leaveGroup,
  };
}
