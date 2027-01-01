"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import {
  PRIVACY_REQUEST_SUMMARY_MAX_LENGTH,
  type PrivacyRequestType,
} from "@/domain/constants/privacy";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "../constants/family-privacy-requests-content";
import type { CreateFamilyPrivacyRequestFormInput, FamilyPrivacyRequestView } from "../types";

export function useFamilyPrivacyRequestCreateForm(params: {
  members: readonly { memberId: string }[];
  onCreate: (
    input: CreateFamilyPrivacyRequestFormInput,
  ) => Promise<ApiEnvelope<FamilyPrivacyRequestView>>;
}) {
  const { members, onCreate } = params;
  const [memberId, setMemberId] = useState(members[0]?.memberId ?? "");
  const [type, setType] = useState<PrivacyRequestType>("access_export");
  const [summary, setSummary] = useState("");
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function clearFeedback(): void {
    setFieldError(null);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function updateMemberId(next: string): void {
    clearFeedback();
    setMemberId(next);
  }

  function updateType(next: PrivacyRequestType): void {
    clearFeedback();
    setType(next);
  }

  function updateSummary(next: string): void {
    clearFeedback();
    setSummary(next);
  }

  async function submit(): Promise<void> {
    if (pending) return;
    clearFeedback();
    if (memberId.length === 0) {
      setFieldError(FAMILY_PRIVACY_REQUESTS_CONTENT.memberRequired);
      return;
    }
    const trimmed = summary.trim();
    if (trimmed.length > PRIVACY_REQUEST_SUMMARY_MAX_LENGTH) {
      setFieldError(FAMILY_PRIVACY_REQUESTS_CONTENT.summaryTooLongMessage);
      return;
    }
    setPending(true);
    const envelope = await onCreate({
      memberId,
      type,
      ...(trimmed.length > 0 ? { summary: trimmed } : {}),
    });
    setPending(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.privacyRequestOpen) {
        setErrorMessage(FAMILY_PRIVACY_REQUESTS_CONTENT.openDuplicateMessage);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSummary("");
    setSuccessMessage(FAMILY_PRIVACY_REQUESTS_CONTENT.createSuccessMessage);
  }

  return {
    memberId,
    type,
    summary,
    pending,
    fieldError,
    errorMessage,
    successMessage,
    setMemberId: updateMemberId,
    setType: updateType,
    setSummary: updateSummary,
    submit,
  };
}
