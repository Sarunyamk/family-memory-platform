"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateMemoryDraftInputSchema } from "@/domain/schemas/memory";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { requestUpdateMemoryDraft } from "../utils/request-update-memory-draft";

export type DraftMetadataField =
  | "title"
  | "description"
  | "category"
  | "theme"
  | "format"
  | "audienceGroupId"
  | "eventPrecision"
  | "eventYear"
  | "eventMonth"
  | "eventDay"
  | "coverMediaId";
export type DraftMetadataValues = Record<DraftMetadataField, string>;

export function useMemoryDraftMetadataForm(params: {
  familyId: string;
  memoryId: string;
  expectedDraftRevision: number;
  initialValues: DraftMetadataValues & { tagMemberIds: readonly string[] };
}) {
  const { familyId, memoryId, expectedDraftRevision, initialValues } = params;
  const router = useRouter();
  const [values, setValues] = useState<DraftMetadataValues>(initialValues);
  const [tagMemberIds, setTagMemberIds] = useState<string[]>([...initialValues.tagMemberIds]);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  function setField(field: DraftMetadataField, value: string): void {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function toggleTag(memberId: string): void {
    setTagMemberIds((current) =>
      current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId],
    );
  }

  async function submit(): Promise<void> {
    if (saving) return;
    setSaving(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    const precision = values.eventPrecision;
    const toNumber = (value: string) => (value.trim() ? Number(value) : undefined);
    const eventDate =
      precision === "unknown"
        ? undefined
        : {
            precision,
            year: toNumber(values.eventYear),
            ...(precision === "month" || precision === "day"
              ? { month: toNumber(values.eventMonth) }
              : {}),
            ...(precision === "day" ? { day: toNumber(values.eventDay) } : {}),
          };
    const parsed = updateMemoryDraftInputSchema.safeParse({
      ...(eventDate ? { eventDate } : {}),
      title: values.title.trim() ? values.title : null,
      description: values.description.trim() ? values.description : null,
      category: values.category,
      theme: values.theme,
      format: values.format,
      audience: values.audienceGroupId
        ? { type: "group", groupId: values.audienceGroupId }
        : "family",
      coverMediaId: values.coverMediaId ? values.coverMediaId : null,
      tagMemberIds: [...tagMemberIds].sort(),
      expectedDraftRevision,
    });
    if (!parsed.success) {
      setSaving(false);
      setErrorMessage(`${MEMORIES_CONTENT.draftEditErrorPrefix}ข้อมูลไม่ถูกต้อง`);
      return;
    }
    const envelope = await requestUpdateMemoryDraft({
      familyId,
      memoryId,
      input: parsed.data,
    });
    setSaving(false);
    if (!envelope.ok) {
      setErrorMessage(MEMORIES_CONTENT.draftEditErrorPrefix + formatApiErrorNotice(envelope.error));
      return;
    }
    setNoticeMessage(MEMORIES_CONTENT.draftEditSaved);
    router.refresh();
  }

  function refreshLatest(): void {
    if (saving) return;
    setErrorMessage(null);
    setNoticeMessage(null);
    router.refresh();
  }

  return {
    values,
    setField,
    tagMemberIds,
    toggleTag,
    saving,
    errorMessage,
    noticeMessage,
    submit,
    refreshLatest,
  };
}
