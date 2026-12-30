"use client";

import { useState, type KeyboardEvent } from "react";
import {
  BOARD_OBJECT_DEFAULTS,
  BOARD_STICKY_BACKGROUND_PALETTE,
  BOARD_STICKY_TEXT_PALETTE,
  BOARD_TEXT_COLOR_PALETTE,
  type BoardStickerAssetId,
} from "@/domain/constants/board-objects";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView, BoardMemberOption, BoardObjectView } from "../types";
import { resolveBoardAddObjectEscapeAction } from "../utils/board-add-object-keydown";
import { buildDefaultBoardObjectTransform } from "../utils/build-default-board-object-transform";
import {
  parseBoardObjectFontSizeInput,
  validateBoardObjectTextInput,
} from "../utils/board-object-form-validation";
import { requestCreateBoardObject } from "../utils/request-create-board-object";

export type BoardCreateObjectKind = "text" | "sticky" | "member_tag" | "sticker";

/** Add-object form state for text, sticky note, member tag, and sticker. */
export function useBoardObjectCreate(params: {
  familyId: string;
  board: BoardDetailView;
  members: readonly BoardMemberOption[];
  onCreated: (object: BoardObjectView) => void;
}) {
  const { familyId, board, members, onCreated } = params;
  const [openKind, setOpenKind] = useState<BoardCreateObjectKind | null>(null);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [textColor, setTextColor] = useState<string>(BOARD_TEXT_COLOR_PALETTE[0].value);
  const [stickyText, setStickyText] = useState("");
  const [stickyBackground, setStickyBackground] = useState<string>(
    BOARD_STICKY_BACKGROUND_PALETTE[0].value,
  );
  const [stickyTextColor, setStickyTextColor] = useState<string>(
    BOARD_STICKY_TEXT_PALETTE[0].value,
  );
  const [fontSize, setFontSize] = useState(String(BOARD_OBJECT_DEFAULTS.text.fontSize));
  const [stickyFontSize, setStickyFontSize] = useState(
    String(BOARD_OBJECT_DEFAULTS.sticky.fontSize),
  );
  const [memberId, setMemberId] = useState(members[0]?.memberId ?? "");
  const [stickerAssetId, setStickerAssetId] = useState<BoardStickerAssetId>(
    BOARD_OBJECT_DEFAULTS.sticker.stickerAssetId,
  );

  function toggleKind(kind: BoardCreateObjectKind): void {
    if (pending) return;
    setOpenKind((current) => (current === kind ? null : kind));
    setErrorMessage(null);
    if (kind === "text") {
      setText("");
      setTextColor(BOARD_TEXT_COLOR_PALETTE[0].value);
      setFontSize(String(BOARD_OBJECT_DEFAULTS.text.fontSize));
    } else if (kind === "sticky") {
      setStickyText("");
      setStickyBackground(BOARD_STICKY_BACKGROUND_PALETTE[0].value);
      setStickyTextColor(BOARD_STICKY_TEXT_PALETTE[0].value);
      setStickyFontSize(String(BOARD_OBJECT_DEFAULTS.sticky.fontSize));
    } else if (kind === "member_tag") {
      setMemberId((current) => current || (members[0]?.memberId ?? ""));
    } else {
      setStickerAssetId(BOARD_OBJECT_DEFAULTS.sticker.stickerAssetId);
    }
  }

  function close(): void {
    if (pending) return;
    setOpenKind(null);
    setErrorMessage(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const action = resolveBoardAddObjectEscapeAction({
      key: event.key,
      isOpen: openKind !== null,
      pending,
    });
    if (action === "ignore") return;
    event.preventDefault();
    event.stopPropagation();
    if (action === "close") {
      const trigger = event.currentTarget.querySelector<HTMLElement>(
        'button[aria-expanded="true"]',
      );
      trigger?.focus();
      close();
    }
  }

  function handleTextChange(value: string): void {
    setText(value);
    setErrorMessage(null);
  }

  function handleStickyTextChange(value: string): void {
    setStickyText(value);
    setErrorMessage(null);
  }

  async function submit(): Promise<void> {
    if (pending || !openKind) return;
    setErrorMessage(null);
    const kind = openKind;
    let input: Parameters<typeof requestCreateBoardObject>[0]["input"] | null = null;
    if (kind === "text") {
      const textError = validateBoardObjectTextInput(text);
      const size = parseBoardObjectFontSizeInput(fontSize);
      if (textError) {
        setErrorMessage(textError);
        return;
      }
      if (size === null) {
        setErrorMessage(BOARDS_CONTENT.objectFontSizeHint);
        return;
      }
      input = {
        type: "text",
        transform: buildDefaultBoardObjectTransform({
          sheetWidth: board.sheet.width,
          sheetHeight: board.sheet.height,
          width: BOARD_OBJECT_DEFAULTS.text.width,
          height: BOARD_OBJECT_DEFAULTS.text.height,
        }),
        payload: { text: text.trim(), color: textColor, fontSize: size },
      };
    } else if (kind === "sticky") {
      const textError = validateBoardObjectTextInput(stickyText);
      const size = parseBoardObjectFontSizeInput(stickyFontSize);
      if (textError) {
        setErrorMessage(textError);
        return;
      }
      if (size === null) {
        setErrorMessage(BOARDS_CONTENT.objectFontSizeHint);
        return;
      }
      input = {
        type: "sticky",
        transform: buildDefaultBoardObjectTransform({
          sheetWidth: board.sheet.width,
          sheetHeight: board.sheet.height,
          width: BOARD_OBJECT_DEFAULTS.sticky.width,
          height: BOARD_OBJECT_DEFAULTS.sticky.height,
        }),
        payload: {
          text: stickyText.trim(),
          backgroundColor: stickyBackground,
          textColor: stickyTextColor,
          fontSize: size,
        },
      };
    } else if (kind === "member_tag") {
      if (!memberId) {
        setErrorMessage(
          members.length === 0
            ? BOARDS_CONTENT.objectMemberNoMembers
            : BOARDS_CONTENT.objectMemberRequired,
        );
        return;
      }
      input = {
        type: "member_tag",
        transform: buildDefaultBoardObjectTransform({
          sheetWidth: board.sheet.width,
          sheetHeight: board.sheet.height,
          width: BOARD_OBJECT_DEFAULTS.memberTag.width,
          height: BOARD_OBJECT_DEFAULTS.memberTag.height,
        }),
        payload: { memberId },
      };
    } else {
      input = {
        type: "sticker",
        transform: buildDefaultBoardObjectTransform({
          sheetWidth: board.sheet.width,
          sheetHeight: board.sheet.height,
          width: BOARD_OBJECT_DEFAULTS.sticker.width,
          height: BOARD_OBJECT_DEFAULTS.sticker.height,
        }),
        payload: { stickerAssetId },
      };
    }
    setPending(true);
    const envelope = await requestCreateBoardObject({
      familyId,
      boardId: board.boardId,
      input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPending(false);
    if (!envelope.ok) {
      setErrorMessage(`${BOARDS_CONTENT.addErrorPrefix}${formatApiErrorNotice(envelope.error)}`);
      return;
    }
    setOpenKind(null);
    onCreated(envelope.data);
  }

  return {
    openKind,
    pending,
    errorMessage,
    text,
    textColor,
    fontSize,
    stickyText,
    stickyBackground,
    stickyTextColor,
    stickyFontSize,
    memberId,
    stickerAssetId,
    members,
    toggleKind,
    close,
    handleKeyDown,
    setText: handleTextChange,
    setTextColor,
    setFontSize,
    setStickyText: handleStickyTextChange,
    setStickyBackground,
    setStickyTextColor,
    setStickyFontSize,
    setMemberId,
    setStickerAssetId,
    submit: () => {
      void submit();
    },
  };
}
