"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createMemoryInputSchema } from "@/domain/schemas/memory";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { requestCreateMemory } from "../utils/request-create-memory";

export type MemoryCreateField =
  | "title"
  | "description"
  | "eventPrecision"
  | "eventYear"
  | "eventMonth"
  | "eventDay"
  | "category"
  | "theme"
  | "format"
  | "audienceGroupId";

export type MemoryCreateFormValues = Record<MemoryCreateField, string>;

export const EMPTY_MEMORY_CREATE_FORM: MemoryCreateFormValues = {
  title: "",
  description: "",
  eventPrecision: "unknown",
  eventYear: "",
  eventMonth: "",
  eventDay: "",
  category: "family_activities",
  theme: "photo_book",
  format: "album",
  audienceGroupId: "",
};

function numberOrUndefined(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return Number(trimmed);
}

export function buildCreateMemoryPayload(values: MemoryCreateFormValues): unknown {
  const precision = values.eventPrecision;
  const eventDate =
    precision === "unknown"
      ? undefined
      : {
          precision,
          ...(precision === "year" || precision === "month" || precision === "day"
            ? { year: numberOrUndefined(values.eventYear) }
            : {}),
          ...(precision === "month" || precision === "day"
            ? { month: numberOrUndefined(values.eventMonth) }
            : {}),
          ...(precision === "day" ? { day: numberOrUndefined(values.eventDay) } : {}),
        };
  return {
    ...(values.title.trim() ? { title: values.title } : {}),
    ...(values.description.trim() ? { description: values.description } : {}),
    ...(eventDate ? { eventDate } : {}),
    category: values.category,
    theme: values.theme,
    format: values.format,
    audience: values.audienceGroupId
      ? { type: "group", groupId: values.audienceGroupId }
      : "family",
  };
}

export function useMemoryCreateForm(params: { familyId: string }) {
  const { familyId } = params;
  const router = useRouter();
  const [values, setValues] = useState<MemoryCreateFormValues>(EMPTY_MEMORY_CREATE_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function setField(field: MemoryCreateField, value: string): void {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(): Promise<void> {
    if (submitting) return;
    setErrorMessage(null);
    const parsed = createMemoryInputSchema.safeParse(buildCreateMemoryPayload(values));
    if (!parsed.success) {
      setErrorMessage(MEMORIES_CONTENT.createErrorPrefix + "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
      return;
    }
    setSubmitting(true);
    const envelope = await requestCreateMemory({ familyId, input: parsed.data });
    setSubmitting(false);
    if (!envelope.ok) {
      setErrorMessage(MEMORIES_CONTENT.createErrorPrefix + formatApiErrorNotice(envelope.error));
      return;
    }
    router.push(`/families/${encodeURIComponent(familyId)}/memories/${envelope.data.memoryId}`);
    router.refresh();
  }

  function reset(): void {
    setValues(EMPTY_MEMORY_CREATE_FORM);
    setErrorMessage(null);
  }

  return { values, setField, submitting, errorMessage, submit, reset };
}
