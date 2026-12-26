"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import {
  requestGrantMemoryTagConsent,
  requestSelfUntagMemory,
} from "../utils/request-memory-tag-actions";

export type MemoryTagActionPending = {
  kind: "untag" | "consent";
  memberId: string;
};

export function useMemoryTagActions(params: {
  familyId: string;
  memoryId: string;
  expectedDraftRevision: number;
}) {
  const { familyId, memoryId, expectedDraftRevision } = params;
  const router = useRouter();
  const [pending, setPending] = useState<MemoryTagActionPending | null>(null);
  const [confirmUntagMemberId, setConfirmUntagMemberId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  async function executeSelfUntag(memberId: string): Promise<void> {
    setPending({ kind: "untag", memberId });
    setErrorMessage(null);
    setNoticeMessage(null);
    const envelope = await requestSelfUntagMemory({
      familyId,
      memoryId,
      memberId,
      expectedDraftRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPending(null);
    if (!envelope.ok) {
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setNoticeMessage(MEMORIES_CONTENT.tagActionsUntagSuccess);
    router.refresh();
  }

  function requestSelfUntag(memberId: string): void {
    if (pending) return;
    setConfirmUntagMemberId(memberId);
    setErrorMessage(null);
    setNoticeMessage(null);
  }

  function cancelConfirm(): void {
    setConfirmUntagMemberId(null);
  }

  function confirmSelfUntag(): void {
    if (!confirmUntagMemberId || pending) return;
    const memberId = confirmUntagMemberId;
    setConfirmUntagMemberId(null);
    void executeSelfUntag(memberId);
  }

  async function grantConsent(memberId: string): Promise<void> {
    if (pending) return;
    setPending({ kind: "consent", memberId });
    setErrorMessage(null);
    setNoticeMessage(null);
    const envelope = await requestGrantMemoryTagConsent({
      familyId,
      memoryId,
      memberId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPending(null);
    if (!envelope.ok) {
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setNoticeMessage(MEMORIES_CONTENT.tagActionsConsentSuccess);
    router.refresh();
  }

  function refreshLatest(): void {
    setErrorMessage(null);
    setNoticeMessage(null);
    router.refresh();
  }

  return {
    pending,
    confirmUntagMemberId,
    errorMessage,
    noticeMessage,
    requestSelfUntag,
    cancelConfirm,
    confirmSelfUntag,
    grantConsent,
    refreshLatest,
  };
}
