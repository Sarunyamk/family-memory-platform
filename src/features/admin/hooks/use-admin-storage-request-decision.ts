"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { StorageUnit } from "@/lib/constants/storage-units";
import { formatStorageInputValue } from "@/lib/format/format-storage-input-value";
import { parseStorageBytesInput } from "@/lib/format/parse-storage-bytes-input";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import type {
  AdminStorageRequestRecord,
  AdminStorageRequestView,
  ApproveStorageRequestResult,
} from "../types";

type PendingAction = "approve" | "reject" | null;

function isConflictCode(code: string): boolean {
  return code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict;
}

export function useAdminStorageRequestDecision(params: {
  request: AdminStorageRequestView;
  onApprove: (
    request: AdminStorageRequestView,
    grantedBytes: number,
  ) => Promise<ApiEnvelope<ApproveStorageRequestResult>>;
  onReject: (
    request: AdminStorageRequestView,
    reason?: string,
  ) => Promise<ApiEnvelope<AdminStorageRequestRecord>>;
}) {
  const { request, onApprove, onReject } = params;
  const initial = formatStorageInputValue(request.requestedBytes);
  const [approveValueInput, setApproveValueInput] = useState(initial.value);
  const [approveUnit, setApproveUnit] = useState<StorageUnit>(initial.unit);
  const [rejectReasonInput, setRejectReasonInput] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  function clearFeedback(): void {
    setFieldError(null);
    setErrorTitle(null);
    setErrorMessage(null);
    setConflict(false);
  }

  async function approve(): Promise<void> {
    if (pendingAction !== null) return;
    clearFeedback();
    const parsed = parseStorageBytesInput(
      approveValueInput,
      approveUnit,
      ADMIN_STORAGE_CONTENT.approveValidation,
    );
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    setPendingAction("approve");
    const envelope = await onApprove(request, parsed.bytes);
    setPendingAction(null);
    if (!envelope.ok) {
      if (isConflictCode(envelope.error.code)) {
        setConflict(true);
        return;
      }
      const hasGrantedFieldError = (envelope.error.fieldErrors ?? []).some(
        (entry) => entry.field === "grantedBytes",
      );
      if (hasGrantedFieldError) {
        setErrorTitle(ADMIN_STORAGE_CONTENT.approveErrorTitle);
        setErrorMessage(ADMIN_STORAGE_CONTENT.approveMustExceedCurrent);
        return;
      }
      setErrorTitle(ADMIN_STORAGE_CONTENT.approveErrorTitle);
      setErrorMessage(formatApiErrorNotice(envelope.error));
    }
  }

  async function reject(): Promise<void> {
    if (pendingAction !== null) return;
    clearFeedback();
    const reason = rejectReasonInput.trim();
    if (reason.length > 500) {
      setFieldError(ADMIN_STORAGE_CONTENT.rejectReasonTooLong);
      return;
    }
    setPendingAction("reject");
    const envelope = await onReject(request, reason.length > 0 ? reason : undefined);
    setPendingAction(null);
    if (!envelope.ok) {
      if (isConflictCode(envelope.error.code)) {
        setConflict(true);
        return;
      }
      setErrorTitle(ADMIN_STORAGE_CONTENT.rejectErrorTitle);
      setErrorMessage(formatApiErrorNotice(envelope.error));
    }
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    approveValueInput,
    setApproveValueInput,
    approveUnit,
    setApproveUnit,
    rejectReasonInput,
    setRejectReasonInput,
    pendingAction,
    fieldError,
    errorTitle,
    errorMessage,
    conflict,
    approve,
    reject,
    reloadLatest,
  };
}
