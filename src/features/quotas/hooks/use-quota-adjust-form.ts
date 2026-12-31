"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { DirectAdjustQuotaResult, QuotaFeatureView } from "../types";
import { parseQuotaCeilingInput } from "../utils/parse-quota-ceiling-input";

export function useQuotaAdjustForm(params: {
  quota: QuotaFeatureView;
  onSubmit: (
    ceiling: number,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DirectAdjustQuotaResult>>;
  onSuccess: (result: DirectAdjustQuotaResult) => void;
}) {
  const { quota, onSubmit, onSuccess } = params;
  const [ceilingInput, setCeilingInput] = useState(String(quota.ceiling));
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(): Promise<void> {
    if (pending) return;
    setFieldError(null);
    setErrorMessage(null);
    setConflict(false);
    const parsed = parseQuotaCeilingInput(ceilingInput, {
      required: QUOTA_CONTENT.adjustValidation.required,
      invalid: QUOTA_CONTENT.adjustValidation.invalid,
    });
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    setPending(true);
    const envelope = await onSubmit(parsed.value, quota.revision);
    setPending(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setCeilingInput(String(envelope.data.quota.ceiling));
    onSuccess(envelope.data);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    ceilingInput,
    setCeilingInput,
    fieldError,
    errorMessage,
    conflict,
    pending,
    submit,
    reloadLatest,
  };
}
