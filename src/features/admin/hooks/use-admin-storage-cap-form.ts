"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { formatStorageInputValue } from "@/lib/format/format-storage-input-value";
import { parseStorageBytesInput } from "@/lib/format/parse-storage-bytes-input";
import type { StorageUnit } from "@/lib/constants/storage-units";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import type { AdminStoragePoolView, UpdateStorageCapResult } from "../types";

function isConflictCode(code: string): boolean {
  return code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict;
}

export function useAdminStorageCapForm(params: {
  family: AdminStoragePoolView;
  onSubmit: (
    storageCapBytes: number,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateStorageCapResult>>;
}) {
  const { family, onSubmit } = params;
  const initial = formatStorageInputValue(family.ceilingBytes);
  const [valueInput, setValueInput] = useState(initial.value);
  const [unit, setUnit] = useState<StorageUnit>(initial.unit);
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  async function submit(): Promise<void> {
    if (pending) return;
    setFieldError(null);
    setErrorMessage(null);
    setConflict(false);
    const parsed = parseStorageBytesInput(valueInput, unit, ADMIN_STORAGE_CONTENT.capValidation);
    if (!parsed.ok) {
      setFieldError(parsed.message);
      return;
    }
    setPending(true);
    const envelope = await onSubmit(parsed.bytes, family.revision);
    setPending(false);
    if (!envelope.ok) {
      if (isConflictCode(envelope.error.code)) {
        setConflict(true);
        return;
      }
      const hasFieldError = (envelope.error.fieldErrors ?? []).some(
        (entry) => entry.field === "storageCapBytes",
      );
      if (hasFieldError) {
        setFieldError(formatApiErrorNotice(envelope.error));
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
    }
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    valueInput,
    setValueInput,
    unit,
    setUnit,
    pending,
    fieldError,
    errorMessage,
    conflict,
    submit,
    reloadLatest,
  };
}
