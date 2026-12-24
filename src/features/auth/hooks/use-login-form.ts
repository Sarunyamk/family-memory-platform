"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { loginFormSchema, type LoginFormValues } from "../schemas/login-form-schema";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestSignIn } from "../utils/request-sign-in";

/**
 * Client-side login form state. The server remains the authority for
 * credentials, rate limits, and session policy; this hook only validates field
 * presence/format and maps the API error envelope to Thai copy.
 */
export function useLoginForm(nextPath: string) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { username: "", passphrase: "", rememberDevice: false },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    const result = await requestSignIn({
      username: values.username,
      password: values.passphrase,
      rememberMe: values.rememberDevice,
    });
    if (!result.ok) {
      setSubmitError(formatApiErrorNotice(result.error));
      return;
    }
    window.location.assign(nextPath);
  });

  return {
    register,
    errors,
    isSubmitting,
    submitError,
    submit,
  };
}
