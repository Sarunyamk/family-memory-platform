"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { FAMILY_SETTINGS_CONTENT } from "../constants/family-settings-content";
import { familySettingsSchema, type FamilySettingsValues } from "../schemas/family-settings-schema";
import { requestUpdateFamily } from "../utils/request-update-family";

export function useFamilySettingsForm(params: {
  familyId: string;
  initialName: string;
  initialTimezone: string;
  initialSettingsRevision: number;
}) {
  const { familyId, initialName, initialTimezone, initialSettingsRevision } = params;
  const router = useRouter();
  const [settingsRevision, setSettingsRevision] = useState(initialSettingsRevision);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FamilySettingsValues>({
    resolver: zodResolver(familySettingsSchema),
    defaultValues: { name: initialName, timezone: initialTimezone },
  });

  const submit = handleSubmit(async (values) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setConflict(false);
    const envelope = await requestUpdateFamily({
      familyId,
      input: {
        name: values.name,
        timezone: values.timezone,
        expectedRevision: settingsRevision,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSettingsRevision(envelope.data.settingsRevision);
    reset({ name: envelope.data.name, timezone: envelope.data.timezone });
    setSuccessMessage(FAMILY_SETTINGS_CONTENT.successMessage);
    router.refresh();
  });

  function resetForm(): void {
    reset();
    setErrorMessage(null);
    setSuccessMessage(null);
    setConflict(false);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    register,
    errors,
    isSubmitting,
    isDirty,
    conflict,
    errorMessage,
    successMessage,
    submit,
    resetForm,
    reloadLatest,
  };
}
