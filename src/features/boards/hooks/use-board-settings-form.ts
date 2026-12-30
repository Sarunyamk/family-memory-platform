"use client";

import { useState } from "react";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView, BoardTheme, BoardView } from "../types";
import { isBoardRevisionConflict } from "../utils/board-errors";
import { requestUpdateBoard } from "../utils/request-update-board";

export function useBoardSettingsForm(params: {
  familyId: string;
  board: BoardDetailView;
  onUpdated: (view: BoardView, notice: string) => void;
}) {
  const { familyId, board, onUpdated } = params;
  const [name, setName] = useState(board.name);
  const [description, setDescription] = useState(board.description ?? "");
  const [theme, setTheme] = useState<BoardTheme>(board.theme);
  const [nameError, setNameError] = useState<string | null>(null);
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  const trimmedName = name.trim();
  const trimmedDescription = description.trim();
  const isDirty =
    trimmedName !== board.name ||
    trimmedDescription !== (board.description ?? "") ||
    theme !== board.theme;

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

  function reset(): void {
    setName(board.name);
    setDescription(board.description ?? "");
    setTheme(board.theme);
    setNameError(null);
    setDescriptionError(null);
    setErrorMessage(null);
    setConflict(false);
  }

  function validate(): boolean {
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
    setConflict(false);
    if (!validate()) return;
    setSubmitting(true);
    const envelope = await requestUpdateBoard({
      familyId,
      boardId: board.boardId,
      input: {
        name: trimmedName,
        description: trimmedDescription ? trimmedDescription : null,
        theme,
        expectedBoardRevision: board.boardRevision,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setSubmitting(false);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    onUpdated(envelope.data, BOARDS_CONTENT.editSuccess);
  }

  return {
    name,
    description,
    theme,
    nameError,
    descriptionError,
    submitting,
    errorMessage,
    conflict,
    isDirty,
    handleNameChange,
    handleDescriptionChange,
    handleThemeChange,
    reset,
    submit,
  };
}
