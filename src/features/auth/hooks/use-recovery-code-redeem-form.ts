"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { RECOVERY_CODE_REDEEM_CONTENT } from "../constants/recovery-code-redeem-content";
import {
  recoveryCodeRedeemSchema,
  type RecoveryCodeRedeemValues,
} from "../schemas/recovery-code-redeem-schema";
import type { RecoveryCodeRedeemData } from "../types";
import { mapFieldErrors } from "../utils/map-field-errors";
import { parseRecoveryCodeRedeemData } from "../utils/parse-recovery-code-redeem-data";
import { requestRecoveryCodeRedeem } from "../utils/request-recovery-code-redeem";
import { resolvePassphraseErrorMessage } from "../utils/resolve-passphrase-error-message";

export function useRecoveryCodeRedeemForm(params: {
  onSuccess: (issued: RecoveryCodeRedeemData) => void;
}) {
  const { onSuccess } = params;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RecoveryCodeRedeemValues>({
    resolver: zodResolver(recoveryCodeRedeemSchema),
    defaultValues: { username: "", code: "", newPassphrase: "", confirmPassphrase: "" },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    const result = await requestRecoveryCodeRedeem({
      username: values.username,
      code: values.code,
      newPassphrase: values.newPassphrase,
    });
    if (result.ok) {
      const issued = parseRecoveryCodeRedeemData(result.data);
      if (!issued) {
        setSubmitError(RECOVERY_CODE_REDEEM_CONTENT.malformedResultError);
        return;
      }
      reset({ username: "", code: "", newPassphrase: "", confirmPassphrase: "" });
      onSuccess(issued);
      return;
    }

    const fieldErrors = mapFieldErrors(result.error.fieldErrors);
    const newPassphraseMessage = resolvePassphraseErrorMessage(fieldErrors.newPassphrase);
    if (newPassphraseMessage) {
      setError(
        "newPassphrase",
        { type: "server", message: newPassphraseMessage },
        { shouldFocus: true },
      );
      return;
    }
    setSubmitError(formatApiErrorNotice(result.error));
  });

  return { register, errors, isSubmitting, submitError, submit };
}
