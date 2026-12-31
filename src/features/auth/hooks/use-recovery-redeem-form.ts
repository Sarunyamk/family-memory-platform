"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { recoveryRedeemSchema, type RecoveryRedeemValues } from "../schemas/recovery-redeem-schema";
import { mapFieldErrors } from "../utils/map-field-errors";
import { readRecoveryTokenFromUrl } from "../utils/read-recovery-token-from-url";
import { requestRecoveryRedeem } from "../utils/request-recovery-redeem";
import { resolvePassphraseErrorMessage } from "../utils/resolve-passphrase-error-message";

export function useRecoveryRedeemForm(params: { onSuccess: () => void }) {
  const { onSuccess } = params;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RecoveryRedeemValues>({
    resolver: zodResolver(recoveryRedeemSchema),
    defaultValues: { code: "", newPassphrase: "", confirmPassphrase: "" },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    const result = await requestRecoveryRedeem({
      token: readRecoveryTokenFromUrl() ?? "",
      code: values.code,
      newPassphrase: values.newPassphrase,
    });
    if (result.ok) {
      onSuccess();
      return;
    }

    const fieldErrors = mapFieldErrors(result.error.fieldErrors);
    const newPassphraseMessage = resolvePassphraseErrorMessage(fieldErrors.newPassphrase);
    if (newPassphraseMessage) {
      setError("newPassphrase", { type: "server", message: newPassphraseMessage });
      return;
    }
    setSubmitError(formatApiErrorNotice(result.error));
  });

  return { register, errors, isSubmitting, submitError, submit };
}
