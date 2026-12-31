"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { groupFormSchema, type GroupFormValues } from "../schemas/group-form-schema";
import type { GroupSummaryView, GroupUpdatedData } from "../types";
import { requestUpdateGroup } from "../utils/request-update-group";

export function useGroupUpdateForm(params: {
  familyId: string;
  group: GroupSummaryView;
  onUpdated: (group: GroupUpdatedData) => void;
}) {
  const { familyId, group, onUpdated } = params;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const form = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: { name: group.name, description: group.description ?? "" },
  });
  const { setFocus } = form;

  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  const submit = form.handleSubmit(async (values) => {
    setSubmitError(null);
    setConflict(false);
    const description = values.description.trim();
    const envelope = await requestUpdateGroup({
      familyId,
      groupId: group.groupId,
      input: {
        name: values.name,
        description: description.length > 0 ? description : null,
        expectedGroupRevision: group.groupRevision,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setSubmitError(formatApiErrorNotice(envelope.error));
      return;
    }
    onUpdated(envelope.data);
  });

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    register: form.register,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    submitError,
    conflict,
    submit,
    reloadLatest,
  };
}
