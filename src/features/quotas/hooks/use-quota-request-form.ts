"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { QuotaFeature } from "@/domain/constants/quotas";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import {
  quotaRequestFormSchema,
  type QuotaRequestFormValues,
} from "../schemas/quota-request-form-schema";
import type { QuotaFeatureView, QuotaRequestCreateInput, QuotaRequestView } from "../types";

export function useQuotaRequestForm(params: {
  quotas: readonly QuotaFeatureView[];
  onCreate: (input: QuotaRequestCreateInput) => Promise<ApiEnvelope<QuotaRequestView>>;
}) {
  const { quotas, onCreate } = params;
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<QuotaRequestFormValues>({
    resolver: zodResolver(quotaRequestFormSchema),
    defaultValues: { feature: "boards", requestedCeiling: "", reason: "" },
  });
  const selectedFeature = useWatch({
    control: form.control,
    name: "feature",
    defaultValue: "boards",
  }) as QuotaFeature;
  const currentCeiling = quotas.find((quota) => quota.feature === selectedFeature)?.ceiling ?? 0;

  const submit = form.handleSubmit(async (values) => {
    setSuccessMessage(null);
    setSubmitError(null);
    const ceiling = Number(values.requestedCeiling);
    if (ceiling <= currentCeiling) {
      form.setError("requestedCeiling", {
        type: "manual",
        message: QUOTA_CONTENT.requestValidation.ceilingNotHigher,
      });
      return;
    }
    const reason = values.reason.trim();
    const envelope = await onCreate({
      feature: values.feature,
      requestedCeiling: ceiling,
      ...(reason.length > 0 ? { reason } : {}),
    });
    if (!envelope.ok) {
      setSubmitError(formatApiErrorNotice(envelope.error));
      return;
    }
    form.reset({ feature: values.feature, requestedCeiling: "", reason: "" });
    setSuccessMessage(QUOTA_CONTENT.requestSuccessMessage);
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    selectedFeature,
    currentCeiling,
    successMessage,
    submitError,
    submit,
  };
}
