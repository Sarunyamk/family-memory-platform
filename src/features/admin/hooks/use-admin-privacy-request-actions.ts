"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES, type ApiErrorCode } from "@/domain/constants/api-errors";
import {
  PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH,
  PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH,
  PRIVACY_REQUEST_REASON_MAX_LENGTH,
} from "@/domain/constants/privacy";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_PRIVACY_REQUESTS_CONTENT } from "../constants/admin-privacy-requests-content";
import type { AdminPrivacyRequestView } from "../types";
import { requestAwaitRequesterAdminPrivacyRequest } from "../utils/request-await-requester-admin-privacy-request";
import { requestRejectAdminPrivacyRequest } from "../utils/request-reject-admin-privacy-request";
import { requestResolveAdminPrivacyRequest } from "../utils/request-resolve-admin-privacy-request";
import { requestStartAdminPrivacyRequest } from "../utils/request-start-admin-privacy-request";
import { requestTriageAdminPrivacyRequest } from "../utils/request-triage-admin-privacy-request";
import { requestWithdrawAdminPrivacyRequest } from "../utils/request-withdraw-admin-privacy-request";

export type AdminPrivacyRequestPendingAction =
  "triage" | "await-requester" | "start" | "resolve" | "reject" | "withdraw" | null;

function isConflictCode(code: ApiErrorCode): boolean {
  return code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict;
}

export function useAdminPrivacyRequestActions(params: {
  request: AdminPrivacyRequestView;
  onUpdated: (request: AdminPrivacyRequestView) => void;
  onSuccess: (message: string) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { request, onUpdated, onSuccess, triggerRef, containerRef, cancelRef } = params;
  const [pendingAction, setPendingAction] = useState<AdminPrivacyRequestPendingAction>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [awaitReason, setAwaitReason] = useState("");
  const [resolveOutcomeCode, setResolveOutcomeCode] = useState("");
  const [resolveOutcomeSummary, setResolveOutcomeSummary] = useState("");
  const [rejectOutcomeCode, setRejectOutcomeCode] = useState("");
  const [rejectOutcomeSummary, setRejectOutcomeSummary] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const busy = pendingAction !== null;
  const isWithdrawing = pendingAction === "withdraw" && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isWithdrawing,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function clearFeedback(): void {
    setFieldError(null);
    setErrorMessage(null);
    setConflict(false);
  }

  function handleFailure(error: ApiErrorPayload): void {
    if (isConflictCode(error.code as ApiErrorCode)) {
      setConflict(true);
      return;
    }
    setErrorMessage(formatApiErrorNotice(error));
  }

  async function triage(): Promise<void> {
    if (busy) return;
    clearFeedback();
    setPendingAction("triage");
    const envelope = await requestTriageAdminPrivacyRequest({
      requestId: request.requestId,
      expectedRequestRevision: request.requestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    onUpdated(envelope.data);
    onSuccess(ADMIN_PRIVACY_REQUESTS_CONTENT.triageSuccessMessage);
  }

  async function start(): Promise<void> {
    if (busy) return;
    clearFeedback();
    setPendingAction("start");
    const envelope = await requestStartAdminPrivacyRequest({
      requestId: request.requestId,
      expectedRequestRevision: request.requestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    onUpdated(envelope.data);
    onSuccess(ADMIN_PRIVACY_REQUESTS_CONTENT.startSuccessMessage);
  }

  async function awaitRequester(): Promise<void> {
    if (busy) return;
    clearFeedback();
    const reason = awaitReason.trim();
    if (reason.length === 0) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterReasonRequired);
      return;
    }
    if (reason.length > PRIVACY_REQUEST_REASON_MAX_LENGTH) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterReasonTooLong);
      return;
    }
    setPendingAction("await-requester");
    const envelope = await requestAwaitRequesterAdminPrivacyRequest({
      requestId: request.requestId,
      expectedRequestRevision: request.requestRevision,
      reason,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    setAwaitReason("");
    onUpdated(envelope.data);
    onSuccess(ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterSuccessMessage);
  }

  async function resolve(): Promise<void> {
    if (busy) return;
    clearFeedback();
    const outcomeCode = resolveOutcomeCode.trim();
    if (outcomeCode.length === 0) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeCodeRequired);
      return;
    }
    if (outcomeCode.length > PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeCodeTooLong);
      return;
    }
    const outcomeSummary = resolveOutcomeSummary.trim();
    if (outcomeSummary.length > PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeSummaryTooLong);
      return;
    }
    setPendingAction("resolve");
    const envelope = await requestResolveAdminPrivacyRequest({
      requestId: request.requestId,
      expectedRequestRevision: request.requestRevision,
      outcomeCode,
      ...(outcomeSummary.length > 0 ? { outcomeSummary } : {}),
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    setResolveOutcomeCode("");
    setResolveOutcomeSummary("");
    onUpdated(envelope.data);
    onSuccess(ADMIN_PRIVACY_REQUESTS_CONTENT.resolveSuccessMessage);
  }

  async function reject(): Promise<void> {
    if (busy) return;
    clearFeedback();
    const outcomeCode = rejectOutcomeCode.trim();
    if (outcomeCode.length > PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeCodeTooLong);
      return;
    }
    const outcomeSummary = rejectOutcomeSummary.trim();
    if (outcomeSummary.length > PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeSummaryTooLong);
      return;
    }
    const reason = rejectReason.trim();
    if (reason.length > PRIVACY_REQUEST_REASON_MAX_LENGTH) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.rejectReasonTooLong);
      return;
    }
    if (outcomeCode.length === 0 && outcomeSummary.length === 0) {
      setFieldError(ADMIN_PRIVACY_REQUESTS_CONTENT.rejectOutcomeRequired);
      return;
    }
    setPendingAction("reject");
    const envelope = await requestRejectAdminPrivacyRequest({
      requestId: request.requestId,
      expectedRequestRevision: request.requestRevision,
      ...(outcomeCode.length > 0 ? { outcomeCode } : {}),
      ...(outcomeSummary.length > 0 ? { outcomeSummary } : {}),
      ...(reason.length > 0 ? { reason } : {}),
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    setRejectOutcomeCode("");
    setRejectOutcomeSummary("");
    setRejectReason("");
    onUpdated(envelope.data);
    onSuccess(ADMIN_PRIVACY_REQUESTS_CONTENT.rejectSuccessMessage);
  }

  function openWithdrawConfirm(): void {
    clearFeedback();
    setConfirming(true);
  }

  function closeWithdrawConfirm(): void {
    setConfirming(false);
  }

  async function confirmWithdraw(): Promise<void> {
    if (busy) return;
    clearFeedback();
    setPendingAction("withdraw");
    const envelope = await requestWithdrawAdminPrivacyRequest({
      requestId: request.requestId,
      expectedRequestRevision: request.requestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    setConfirming(false);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    onUpdated(envelope.data);
    onSuccess(ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    pendingAction,
    busy,
    isWithdrawing,
    fieldError,
    errorMessage,
    conflict,
    confirming,
    awaitReason,
    setAwaitReason,
    resolveOutcomeCode,
    setResolveOutcomeCode,
    resolveOutcomeSummary,
    setResolveOutcomeSummary,
    rejectOutcomeCode,
    setRejectOutcomeCode,
    rejectOutcomeSummary,
    setRejectOutcomeSummary,
    rejectReason,
    setRejectReason,
    confirmDialogKeyDown,
    triage,
    start,
    awaitRequester,
    resolve,
    reject,
    openWithdrawConfirm,
    closeWithdrawConfirm,
    confirmWithdraw,
    reloadLatest,
  };
}
