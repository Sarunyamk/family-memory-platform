"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { DEFAULT_FAMILY_TIMEZONE } from "@/domain/constants/families";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { FAMILY_CREATION_CONTENT } from "../constants/family-creation-content";
import { familyCreationSchema, type FamilyCreationValues } from "../schemas/family-creation-schema";
import { requestCreateFamily } from "../utils/request-create-family";

export function useFamilyCreationForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FamilyCreationValues>({
    resolver: zodResolver(familyCreationSchema),
    defaultValues: { name: "", timezone: DEFAULT_FAMILY_TIMEZONE },
  });

  const submit = handleSubmit(async (values) => {
    setErrorMessage(null);
    const envelope = await requestCreateFamily({
      input: { name: values.name, timezone: values.timezone },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.familyCreationNotAllowed) {
        setErrorMessage(FAMILY_CREATION_CONTENT.forbiddenMessage);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    router.push(`/families/${encodeURIComponent(envelope.data.familyId)}/members/new`);
  });

  return {
    register,
    errors,
    isSubmitting,
    errorMessage,
    submit,
  };
}
