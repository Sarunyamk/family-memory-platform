"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { GROUPS_CONTENT } from "../constants/groups-content";
import type { GroupUpdatedData } from "../types";

/** Inline group edit form state + keyboard focus return to the edit trigger. */
export function useGroupItemEditState(params: {
  onUpdated: (group: GroupUpdatedData) => void;
  editTriggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const { onUpdated, editTriggerRef } = params;
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const wasEditingRef = useRef(false);

  useEffect(() => {
    const shouldRestore = wasEditingRef.current && !editing;
    wasEditingRef.current = editing;
    if (shouldRestore) editTriggerRef.current?.focus();
  }, [editTriggerRef, editing]);

  function openEdit(): void {
    setNotice(null);
    setEditing(true);
  }

  function cancelEdit(): void {
    setEditing(false);
  }

  function handleUpdated(updated: GroupUpdatedData): void {
    onUpdated(updated);
    setEditing(false);
    setNotice(GROUPS_CONTENT.updateSuccessMessage);
  }

  return { editing, notice, openEdit, cancelEdit, handleUpdated };
}
