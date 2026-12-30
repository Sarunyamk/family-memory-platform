"use client";

import { useState } from "react";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardTheme, BoardView } from "../types";
import { requestCreateBoard } from "../utils/request-create-board";

export function useBoardCreateForm(params: {
  familyId: string;
  onCreated: (board: BoardView) => void | Promise<void>;
}) {
  const { familyId, onCreated } = params;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<BoardTheme>("memory");
  const [nameError, setNameError] = useState<string | null>(null);
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleNameChange(value: string): void {
    setName(value);
    setNameError(null);
    setErrorMessage(null);
  }

  function handleDescriptionChange(value: string): void {
    setDescription(value);
    setDescriptionError(null);
    setErrorMessage(null);
  }

  function handleThemeChange(value: BoardTheme): void {
    setTheme(value);
    setErrorMessage(null);
  }

  function validate(): boolean {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    let valid = true;
    if (trimmedName.length === 0) {
      setNameError(BOARDS_CONTENT.nameRequired);
      valid = false;
    } else if (trimmedName.length > BOARD_LIMITS.nameMaxLength) {
      setNameError(BOARDS_CONTENT.nameTooLong);
      valid = false;
    } else {
      setNameError(null);
    }
    if (trimmedDescription.length > BOARD_LIMITS.descriptionMaxLength) {
      setDescriptionError(BOARDS_CONTENT.descriptionTooLong);
      valid = false;
    } else {
      setDescriptionError(null);
    }
    return valid;
  }

  async function submit(): Promise<void> {
    if (submitting) return;
    setErrorMessage(null);
    if (!validate()) return;
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    setSubmitting(true);
    const envelope = await requestCreateBoard({
      familyId,
      input: {
        name: trimmedName,
        description: trimmedDescription ? trimmedDescription : null,
        theme,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      setSubmitting(false);
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    await onCreated(envelope.data);
    setSubmitting(false);
  }

  return {
    name,
    description,
    theme,
    nameError,
    descriptionError,
    submitting,
    errorMessage,
    handleNameChange,
    handleDescriptionChange,
    handleThemeChange,
    submit,
  };
}
