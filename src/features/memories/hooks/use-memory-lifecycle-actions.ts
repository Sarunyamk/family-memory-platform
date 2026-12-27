"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import {
  MEMORIES_CONTENT,
  MEMORY_LIFECYCLE_CONFIRM,
  type MemoryLifecycleAction,
} from "../constants/memories-content";
import { requestDeleteMemory } from "../utils/request-delete-memory";
import { requestMemoryStatusAction, requestPublishMemory } from "../utils/request-memory-lifecycle";

const SUCCESS_MESSAGE: Record<MemoryLifecycleAction, string> = {
  publish: MEMORIES_CONTENT.lifecyclePublishSuccess,
  unpublish: MEMORIES_CONTENT.lifecycleUnpublishSuccess,
  archive: MEMORIES_CONTENT.lifecycleArchiveSuccess,
  unarchive: MEMORIES_CONTENT.lifecycleUnarchiveSuccess,
  delete: MEMORIES_CONTENT.lifecycleDeleteSuccess,
};

export function useMemoryLifecycleActions(params: {
  familyId: string;
  memoryId: string;
  draftRevision: number;
  statusRevision: number;
}) {
  const { familyId, memoryId, draftRevision, statusRevision } = params;
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<MemoryLifecycleAction | null>(null);
  const [confirmAction, setConfirmAction] = useState<MemoryLifecycleAction | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [noticeAction, setNoticeAction] = useState<MemoryLifecycleAction | null>(null);

  async function executeAction(action: MemoryLifecycleAction): Promise<void> {
    setPendingAction(action);
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeAction(null);
    const idempotencyKey = globalThis.crypto.randomUUID();
    if (action === "delete") {
      const envelope = await requestDeleteMemory({
        familyId,
        memoryId,
        expectedStatusRevision: statusRevision,
        idempotencyKey,
      });
      setPendingAction(null);
      if (!envelope.ok) {
        setErrorMessage(formatApiErrorNotice(envelope.error));
        return;
      }
      router.push(`/families/${encodeURIComponent(familyId)}/memories?memoryDeleted=1`);
      router.refresh();
      return;
    }
    const envelope =
      action === "publish"
        ? await requestPublishMemory({
            familyId,
            memoryId,
            expectedDraftRevision: draftRevision,
            idempotencyKey,
          })
        : await requestMemoryStatusAction({
            familyId,
            memoryId,
            action,
            expectedStatusRevision: statusRevision,
            idempotencyKey,
          });
    setPendingAction(null);
    if (!envelope.ok) {
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setNoticeMessage(SUCCESS_MESSAGE[action]);
    setNoticeAction(action);
    router.refresh();
  }

  function requestAction(action: MemoryLifecycleAction): void {
    if (pendingAction) return;
    if (MEMORY_LIFECYCLE_CONFIRM[action]) {
      setConfirmAction(action);
      setErrorMessage(null);
      setNoticeMessage(null);
      setNoticeAction(null);
      return;
    }
    void executeAction(action);
  }

  function cancelConfirm(): void {
    setConfirmAction(null);
  }

  function confirmPending(): void {
    if (!confirmAction || pendingAction) return;
    const action = confirmAction;
    setConfirmAction(null);
    void executeAction(action);
  }

  function refreshLatest(): void {
    setErrorMessage(null);
    setNoticeMessage(null);
    setNoticeAction(null);
    router.refresh();
  }

  return {
    pendingAction,
    confirmAction,
    errorMessage,
    noticeMessage,
    noticeAction,
    requestAction,
    cancelConfirm,
    confirmPending,
    refreshLatest,
  };
}
