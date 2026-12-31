"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { StorageUnit } from "@/lib/constants/storage-units";
import { parseStorageBytesInput } from "@/lib/format/parse-storage-bytes-input";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { StorageRequestCreateInput, StorageRequestView } from "../types";

export function useFamilyStorageRequestForm(params: {
  currentCeilingBytes: number;
  onCreate: (input: StorageRequestCreateInput) => Promise<ApiEnvelope<StorageRequestView>>;
}) {
  const { currentCeilingBytes, onCreate } = params;
  const [valueInput, setValueInput] = useState("");
  const [unit, setUnit] = useState<StorageUnit>("MB");
  const [reasonInput, setReasonInput] = useState("");
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function clearFeedback(): void {
    setFieldError(null);
    setErrorMessage(null);
  }

  async function submit(): Promise<void> {
    if (pending) return;
    clearFeedback();
    const parsed = parseStorageBytesInput(valueInput, unit, QUOTA_CONTENT.storageRequestValidation);
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    if (parsed.bytes <= currentCeilingBytes) {
      setFieldError(QUOTA_CONTENT.storageRequestValidation.notHigher);
      return;
    }
    const reason = reasonInput.trim();
    if (reason.length > 500) {
      setFieldError(QUOTA_CONTENT.storageRequestReasonHint);
      return;
    }
    setPending(true);
    const envelope = await onCreate({
      requestedBytes: parsed.bytes,
      ...(reason.length > 0 ? { reason } : {}),
    });
    setPending(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.quotaRequestPending) {
        setErrorMessage(QUOTA_CONTENT.storageRequestPendingDuplicateMessage);
        return;
      }
      const fieldCodes = envelope.error.fieldErrors ?? [];
      if (
        fieldCodes.some(
          (entry) =>
            entry.field === "requestedBytes" && entry.code === "MUST_EXCEED_CURRENT_CEILING",
        )
      ) {
        setFieldError(QUOTA_CONTENT.storageRequestValidation.notHigher);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setValueInput("");
    setUnit("MB");
    setReasonInput("");
  }

  return {
    valueInput,
    setValueInput,
    unit,
    setUnit,
    reasonInput,
    setReasonInput,
    pending,
    fieldError,
    errorMessage,
    submit,
  };
}
