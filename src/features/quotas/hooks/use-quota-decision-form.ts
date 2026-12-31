"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { ApproveQuotaRequestResult, QuotaRequestView } from "../types";
import { parseQuotaCeilingInput } from "../utils/parse-quota-ceiling-input";

type DecisionPendingAction = "approve" | "reject" | null;

function isConflictCode(code: string): boolean {
  return code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict;
}

export function useQuotaDecisionForm(params: {
  request: QuotaRequestView;
  onApprove: (grantedCeiling: number) => Promise<ApiEnvelope<ApproveQuotaRequestResult>>;
  onReject: (reason?: string) => Promise<ApiEnvelope<QuotaRequestView>>;
}) {
  const { request, onApprove, onReject } = params;
  const [approveCeilingInput, setApproveCeilingInput] = useState(String(request.requestedCeiling));
  const [rejectReasonInput, setRejectReasonInput] = useState("");
  const [pendingAction, setPendingAction] = useState<DecisionPendingAction>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function clearFeedback(): void {
    setFieldError(null);
    setErrorTitle(null);
    setErrorMessage(null);
    setConflict(false);
  }

  async function approve(): Promise<void> {
    if (pendingAction !== null) return;
    clearFeedback();
    const parsed = parseQuotaCeilingInput(approveCeilingInput, {
      required: QUOTA_CONTENT.approveValidationInvalid,
      invalid: QUOTA_CONTENT.approveValidationInvalid,
    });
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    setPendingAction("approve");
    const envelope = await onApprove(parsed.value);
    setPendingAction(null);
    if (!envelope.ok) {
      if (isConflictCode(envelope.error.code)) {
        setConflict(true);
        return;
      }
      setErrorTitle(QUOTA_CONTENT.approveErrorTitle);
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(QUOTA_CONTENT.approveSuccessMessage);
  }

  async function reject(): Promise<void> {
    if (pendingAction !== null) return;
    clearFeedback();
    const reason = rejectReasonInput.trim();
    if (reason.length > 500) {
      setFieldError(QUOTA_CONTENT.rejectReasonTooLong);
      return;
    }
    setPendingAction("reject");
    const envelope = await onReject(reason.length > 0 ? reason : undefined);
    setPendingAction(null);
    if (!envelope.ok) {
      if (isConflictCode(envelope.error.code)) {
        setConflict(true);
        return;
      }
      setErrorTitle(QUOTA_CONTENT.rejectErrorTitle);
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(QUOTA_CONTENT.rejectSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    approveCeilingInput,
    setApproveCeilingInput,
    rejectReasonInput,
    setRejectReasonInput,
    pendingAction,
    fieldError,
    errorTitle,
    errorMessage,
    conflict,
    successMessage,
    approve,
    reject,
    reloadLatest,
  };
}
