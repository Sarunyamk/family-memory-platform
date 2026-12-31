"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import {
  adminCreateUserSchema,
  type AdminCreateUserValues,
} from "../schemas/admin-create-user-schema";
import type { CreatePendingUserResult } from "../types";

export function useAdminCreateUserForm(params: {
  onCreate: (username: string) => Promise<ApiEnvelope<CreatePendingUserResult>>;
}) {
  const { onCreate } = params;
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useForm<AdminCreateUserValues>({
    resolver: zodResolver(adminCreateUserSchema),
    defaultValues: { username: "" },
  });

  const submit = form.handleSubmit(async (values) => {
    setSuccessMessage(null);
    setSubmitError(null);
    const username = values.username.trim();
    const envelope = await onCreate(username);
    if (!envelope.ok) {
      setSubmitError(formatApiErrorNotice(envelope.error));
      return;
    }
    form.reset({ username: "" });
    setSuccessMessage(
      `${ADMIN_ACCOUNTS_CONTENT.createUserSuccessPrefix}${envelope.data.username}${ADMIN_ACCOUNTS_CONTENT.createUserSuccessSuffix}`,
    );
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    successMessage,
    submitError,
    submit,
  };
}
