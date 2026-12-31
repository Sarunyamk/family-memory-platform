"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { GROUPS_CONTENT } from "../constants/groups-content";
import { groupFormSchema, type GroupFormValues } from "../schemas/group-form-schema";
import type { GroupCreatedData } from "../types";
import { requestCreateGroup } from "../utils/request-create-group";

export function useGroupCreateForm(params: {
  familyId: string;
  onCreated: (group: GroupCreatedData) => void;
}) {
  const { familyId, onCreated } = params;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const form = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: { name: "", description: "" },
  });

  const submit = form.handleSubmit(async (values) => {
    setSubmitError(null);
    setSuccessMessage(null);
    const description = values.description.trim();
    const envelope = await requestCreateGroup({
      familyId,
      input: {
        name: values.name,
        ...(description.length > 0 ? { description } : {}),
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      setSubmitError(formatApiErrorNotice(envelope.error));
      return;
    }
    form.reset();
    setSuccessMessage(GROUPS_CONTENT.createSuccessMessage);
    onCreated(envelope.data);
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    submitError,
    successMessage,
    submit,
  };
}
