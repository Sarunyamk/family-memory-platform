"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { CHANGE_PASSWORD_CONTENT } from "../constants/change-password-content";
import { changePasswordSchema, type ChangePasswordValues } from "../schemas/change-password-schema";
import { mapFieldErrors } from "../utils/map-field-errors";
import { requestChangePassword } from "../utils/request-change-password";
import { resolveChangePasswordError } from "../utils/resolve-change-password-error";
import { resolvePassphraseErrorMessage } from "../utils/resolve-passphrase-error-message";

export function useChangePasswordForm() {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassphrase: "",
      newPassphrase: "",
      confirmPassphrase: "",
    },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSuccessMessage(null);
    const result = await requestChangePassword({
      currentPassword: values.currentPassphrase,
      newPassword: values.newPassphrase,
      revokeOtherSessions: true,
    });
    if (result.ok) {
      reset();
      setSuccessMessage(CHANGE_PASSWORD_CONTENT.success);
      return;
    }

    const fieldErrors = mapFieldErrors(result.error.fieldErrors);
    const newPassphraseMessage = resolvePassphraseErrorMessage(fieldErrors.newPassword);
    if (newPassphraseMessage) {
      setError("newPassphrase", { type: "server", message: newPassphraseMessage });
      return;
    }
    const resolution = resolveChangePasswordError(result.error);
    if (resolution.field === "currentPassphrase") {
      setError("currentPassphrase", { type: "server", message: resolution.message });
      return;
    }
    setSubmitError(resolution.message);
  });

  return { register, errors, isSubmitting, submitError, successMessage, submit };
}
