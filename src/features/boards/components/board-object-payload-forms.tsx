"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import {
  BOARD_OBJECT_LIMITS,
  BOARD_STICKER_ASSET_IDS,
  BOARD_STICKY_BACKGROUND_PALETTE,
  BOARD_STICKY_TEXT_PALETTE,
  BOARD_TEXT_COLOR_PALETTE,
  type BoardStickerAssetId,
} from "@/domain/constants/board-objects";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type {
  BoardImageObjectView,
  BoardMemberTagObjectView,
  BoardMemberOption,
  BoardObjectView,
  BoardStickerObjectView,
  BoardStickyObjectView,
  BoardTextObjectView,
} from "../types";
import {
  boardCropToPercentValues,
  isBoardCropFormDirty,
  validateBoardCropPercentValues,
  type BoardCropErrorCode,
  type BoardCropField,
  type BoardCropValidationResult,
} from "../utils/board-object-crop-form";
import {
  buildBoardMemberTagPayloadSubmission,
  buildBoardStickerPayloadSubmission,
  buildBoardStickyPayloadSubmission,
  buildBoardTextPayloadSubmission,
  parseBoardObjectFontSizeInput,
  validateBoardObjectTextInput,
} from "../utils/board-object-form-validation";
import { BoardColorField } from "./board-color-field";
import { BoardStickerOptions } from "./board-sticker-options";

const CROP_ERROR_MESSAGES: Record<BoardCropErrorCode, string> = {
  invalid: BOARDS_CONTENT.imageCropErrorInvalid,
  min_size: BOARDS_CONTENT.imageCropErrorMinSize,
  out_of_bounds: BOARDS_CONTENT.imageCropErrorOutOfBounds,
};

function cropFieldError(
  validation: BoardCropValidationResult,
  field: BoardCropField,
): string | undefined {
  const code = validation.ok ? undefined : validation.errors[field];
  return code ? CROP_ERROR_MESSAGES[code] : undefined;
}

function BoardImagePayloadForm({
  familyId,
  object,
  disabled,
  onSubmit,
  onReplaceMedia,
}: {
  familyId: string;
  object: BoardImageObjectView;
  disabled: boolean;
  onSubmit: PayloadSubmit;
  onReplaceMedia?: (object: BoardImageObjectView, mediaId: string) => Promise<boolean>;
}) {
  const initial = boardCropToPercentValues(object.payload.crop);
  const [x, setX] = useState(initial.x);
  const [y, setY] = useState(initial.y);
  const [width, setWidth] = useState(initial.width);
  const [height, setHeight] = useState(initial.height);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [replaceBusy, setReplaceBusy] = useState(false);
  const values = { x, y, width, height };
  const validation = validateBoardCropPercentValues(values);
  const dirty = isBoardCropFormDirty(object.payload.crop, values);
  const inputsDisabled = disabled || replaceBusy;

  function reset(): void {
    const next = boardCropToPercentValues(object.payload.crop);
    setX(next.x);
    setY(next.y);
    setWidth(next.width);
    setHeight(next.height);
  }

  function save(): void {
    void (validation.ok && !inputsDisabled && dirty
      ? onSubmit({ crop: validation.crop })
      : Promise.resolve(false));
  }

  async function handleReplaceSelect(mediaId: string): Promise<boolean> {
    const canAttempt = Boolean(onReplaceMedia) && !replaceBusy;
    setReplaceBusy(canAttempt);
    const ok = canAttempt && onReplaceMedia ? await onReplaceMedia(object, mediaId) : false;
    setReplaceBusy(false);
    setPickerOpen((open) => (ok ? false : open));
    return ok;
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-meta text-ink-2">{BOARDS_CONTENT.imageCropHint}</p>
      <div className="grid grid-cols-2 gap-2">
        <TextField
          id={`board-edit-image-crop-x-${object.objectId}`}
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step={1}
          label={BOARDS_CONTENT.imageCropXLabel}
          error={cropFieldError(validation, "x")}
          value={x}
          disabled={inputsDisabled}
          onChange={(event) => setX(event.target.value)}
        />
        <TextField
          id={`board-edit-image-crop-y-${object.objectId}`}
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step={1}
          label={BOARDS_CONTENT.imageCropYLabel}
          error={cropFieldError(validation, "y")}
          value={y}
          disabled={inputsDisabled}
          onChange={(event) => setY(event.target.value)}
        />
        <TextField
          id={`board-edit-image-crop-width-${object.objectId}`}
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step={1}
          label={BOARDS_CONTENT.imageCropWidthLabel}
          error={cropFieldError(validation, "width")}
          value={width}
          disabled={inputsDisabled}
          onChange={(event) => setWidth(event.target.value)}
        />
        <TextField
          id={`board-edit-image-crop-height-${object.objectId}`}
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step={1}
          label={BOARDS_CONTENT.imageCropHeightLabel}
          error={cropFieldError(validation, "height")}
          value={height}
          disabled={inputsDisabled}
          onChange={(event) => setHeight(event.target.value)}
        />
      </div>
      <BoardPayloadButtons
        disabled={inputsDisabled}
        pending={inputsDisabled}
        saveDisabled={!validation.ok}
        dirty={dirty}
        onReset={reset}
        onSave={save}
      />
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <p className="text-meta text-ink-2">{BOARDS_CONTENT.replaceMediaPickerHint}</p>
        <div>
          <Button
            type="button"
            variant="secondary"
            aria-expanded={pickerOpen}
            disabled={disabled || replaceBusy || !onReplaceMedia}
            onClick={() => setPickerOpen((open) => !open)}
          >
            {replaceBusy ? BOARDS_CONTENT.payloadSaving : BOARDS_CONTENT.replaceMediaAction}
          </Button>
        </div>
        {pickerOpen && onReplaceMedia ? (
          <MediaLibraryPicker
            familyId={familyId}
            onSelect={handleReplaceSelect}
            onClose={() => setPickerOpen(false)}
          />
        ) : null}
      </div>
    </div>
  );
}

type PayloadSubmit = (payload: Record<string, unknown>) => Promise<boolean>;

type FormButtonsProps = {
  disabled: boolean;
  pending: boolean;
  saveDisabled?: boolean;
  dirty: boolean;
  onReset: () => void;
  onSave: () => void;
};

function BoardPayloadButtons({
  disabled,
  pending,
  saveDisabled = false,
  dirty,
  onReset,
  onSave,
}: FormButtonsProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        variant="primary"
        disabled={disabled || saveDisabled || !dirty}
        onClick={onSave}
      >
        {pending ? BOARDS_CONTENT.payloadSaving : BOARDS_CONTENT.payloadSave}
      </Button>
      <Button type="button" variant="secondary" disabled={disabled || !dirty} onClick={onReset}>
        {BOARDS_CONTENT.payloadReset}
      </Button>
      {!dirty ? (
        <span className="text-meta text-muted">{BOARDS_CONTENT.payloadNoChanges}</span>
      ) : null}
    </div>
  );
}

function BoardTextPayloadForm({
  object,
  disabled,
  onSubmit,
}: {
  object: BoardTextObjectView;
  disabled: boolean;
  onSubmit: PayloadSubmit;
}) {
  const [text, setText] = useState(object.payload.text);
  const [color, setColor] = useState(object.payload.color);
  const [fontSizeText, setFontSizeText] = useState(String(object.payload.fontSize));
  const trimmed = text.trim();
  const parsedSize = parseBoardObjectFontSizeInput(fontSizeText);
  const validationError = validateBoardObjectTextInput(text);
  const sizeError = parsedSize === null ? BOARDS_CONTENT.objectFontSizeHint : null;
  const dirty =
    trimmed !== object.payload.text ||
    color.toLowerCase() !== object.payload.color.toLowerCase() ||
    parsedSize !== object.payload.fontSize;

  function reset(): void {
    setText(object.payload.text);
    setColor(object.payload.color);
    setFontSizeText(String(object.payload.fontSize));
  }

  function save(): void {
    const payload = buildBoardTextPayloadSubmission({
      disabled,
      dirty,
      validationError,
      parsedSize,
      trimmed,
      color,
    });
    void (payload !== null ? onSubmit(payload) : Promise.resolve(false));
  }

  return (
    <div className="flex flex-col gap-3">
      <TextAreaField
        id={`board-edit-text-${object.objectId}`}
        label={BOARDS_CONTENT.objectTextLabel}
        placeholder={BOARDS_CONTENT.objectTextPlaceholder}
        error={validationError ? validationError : undefined}
        value={text}
        maxLength={BOARD_OBJECT_LIMITS.textMaxLength}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <BoardColorField
          id={`board-edit-text-color-${object.objectId}`}
          label={BOARDS_CONTENT.objectTextColorLabel}
          value={color}
          palette={BOARD_TEXT_COLOR_PALETTE}
          disabled={disabled}
          onChange={setColor}
        />
        <TextField
          id={`board-edit-text-size-${object.objectId}`}
          type="number"
          inputMode="numeric"
          min={BOARD_OBJECT_LIMITS.fontSizeMin}
          max={BOARD_OBJECT_LIMITS.fontSizeMax}
          label={BOARDS_CONTENT.objectFontSizeLabel}
          hint={BOARDS_CONTENT.objectFontSizeHint}
          error={sizeError ?? undefined}
          value={fontSizeText}
          disabled={disabled}
          onChange={(event) => setFontSizeText(event.target.value)}
          containerClassName="max-w-[190px]"
        />
      </div>
      <BoardPayloadButtons
        disabled={disabled}
        pending={disabled}
        saveDisabled={Boolean(validationError) || parsedSize === null}
        dirty={dirty}
        onReset={reset}
        onSave={() => {
          void save();
        }}
      />
    </div>
  );
}

function BoardStickyPayloadForm({
  object,
  disabled,
  onSubmit,
}: {
  object: BoardStickyObjectView;
  disabled: boolean;
  onSubmit: PayloadSubmit;
}) {
  const [text, setText] = useState(object.payload.text);
  const [backgroundColor, setBackgroundColor] = useState(object.payload.backgroundColor);
  const [textColor, setTextColor] = useState(object.payload.textColor);
  const [fontSizeText, setFontSizeText] = useState(String(object.payload.fontSize));
  const trimmed = text.trim();
  const parsedSize = parseBoardObjectFontSizeInput(fontSizeText);
  const validationError = validateBoardObjectTextInput(text);
  const sizeError = parsedSize === null ? BOARDS_CONTENT.objectFontSizeHint : null;
  const dirty =
    trimmed !== object.payload.text ||
    backgroundColor.toLowerCase() !== object.payload.backgroundColor.toLowerCase() ||
    textColor.toLowerCase() !== object.payload.textColor.toLowerCase() ||
    parsedSize !== object.payload.fontSize;

  function reset(): void {
    setText(object.payload.text);
    setBackgroundColor(object.payload.backgroundColor);
    setTextColor(object.payload.textColor);
    setFontSizeText(String(object.payload.fontSize));
  }

  function save(): void {
    const payload = buildBoardStickyPayloadSubmission({
      disabled,
      dirty,
      validationError,
      parsedSize,
      trimmed,
      backgroundColor,
      textColor,
    });
    void (payload !== null ? onSubmit(payload) : Promise.resolve(false));
  }

  return (
    <div className="flex flex-col gap-3">
      <TextAreaField
        id={`board-edit-sticky-${object.objectId}`}
        label={BOARDS_CONTENT.objectTextLabel}
        placeholder={BOARDS_CONTENT.objectTextPlaceholder}
        error={validationError ? validationError : undefined}
        value={text}
        maxLength={BOARD_OBJECT_LIMITS.textMaxLength}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <BoardColorField
          id={`board-edit-sticky-bg-${object.objectId}`}
          label={BOARDS_CONTENT.objectBackgroundColorLabel}
          value={backgroundColor}
          palette={BOARD_STICKY_BACKGROUND_PALETTE}
          disabled={disabled}
          onChange={setBackgroundColor}
        />
        <BoardColorField
          id={`board-edit-sticky-text-color-${object.objectId}`}
          label={BOARDS_CONTENT.objectStickyTextColorLabel}
          value={textColor}
          palette={BOARD_STICKY_TEXT_PALETTE}
          disabled={disabled}
          onChange={setTextColor}
        />
      </div>
      <TextField
        id={`board-edit-sticky-size-${object.objectId}`}
        type="number"
        inputMode="numeric"
        min={BOARD_OBJECT_LIMITS.fontSizeMin}
        max={BOARD_OBJECT_LIMITS.fontSizeMax}
        label={BOARDS_CONTENT.objectFontSizeLabel}
        hint={BOARDS_CONTENT.objectFontSizeHint}
        error={sizeError ?? undefined}
        value={fontSizeText}
        disabled={disabled}
        onChange={(event) => setFontSizeText(event.target.value)}
        containerClassName="max-w-[190px]"
      />
      <BoardPayloadButtons
        disabled={disabled}
        pending={disabled}
        saveDisabled={Boolean(validationError) || parsedSize === null}
        dirty={dirty}
        onReset={reset}
        onSave={() => {
          void save();
        }}
      />
    </div>
  );
}

function BoardMemberTagPayloadForm({
  object,
  members,
  disabled,
  onSubmit,
}: {
  object: BoardMemberTagObjectView;
  members: readonly BoardMemberOption[];
  disabled: boolean;
  onSubmit: PayloadSubmit;
}) {
  const originalMemberId = object.payload.member.memberId ?? "";
  const [memberId, setMemberId] = useState(originalMemberId || (members[0]?.memberId ?? ""));
  const dirty = memberId !== originalMemberId && memberId.length > 0;

  function save(): void {
    const payload = buildBoardMemberTagPayloadSubmission({ disabled, dirty, memberId });
    void (payload !== null ? onSubmit(payload) : Promise.resolve(false));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`board-edit-member-${object.objectId}`}
          className="text-label font-medium text-foreground"
        >
          {BOARDS_CONTENT.objectMemberLabel}
        </label>
        <select
          id={`board-edit-member-${object.objectId}`}
          className={TEXT_FIELD_INPUT_CLASSES}
          value={memberId}
          disabled={disabled || members.length === 0}
          onChange={(event) => setMemberId(event.target.value)}
        >
          {members.map((member) => (
            <option key={member.memberId} value={member.memberId}>
              {member.alias ? `${member.nickname} (${member.alias})` : member.nickname}
            </option>
          ))}
        </select>
        {members.length === 0 ? (
          <p className="text-meta text-muted">{BOARDS_CONTENT.objectMemberNoMembers}</p>
        ) : null}
      </div>
      <BoardPayloadButtons
        disabled={disabled}
        pending={disabled}
        saveDisabled={members.length === 0}
        dirty={dirty}
        onReset={() => setMemberId(originalMemberId || (members[0]?.memberId ?? ""))}
        onSave={() => {
          void save();
        }}
      />
    </div>
  );
}

function BoardStickerPayloadForm({
  object,
  disabled,
  onSubmit,
}: {
  object: BoardStickerObjectView;
  disabled: boolean;
  onSubmit: PayloadSubmit;
}) {
  const originalAssetId = (BOARD_STICKER_ASSET_IDS.find(
    (id) => id === object.payload.stickerAssetId,
  ) ?? BOARD_STICKER_ASSET_IDS[0]) as BoardStickerAssetId;
  const [assetId, setAssetId] = useState<BoardStickerAssetId>(originalAssetId);
  const dirty = assetId !== originalAssetId;

  function save(): void {
    const payload = buildBoardStickerPayloadSubmission({ disabled, dirty, assetId });
    void (payload !== null ? onSubmit(payload) : Promise.resolve(false));
  }

  return (
    <div className="flex flex-col gap-3">
      <BoardStickerOptions
        legend={BOARDS_CONTENT.objectStickerLabel}
        value={assetId}
        disabled={disabled}
        onChange={setAssetId}
      />
      <BoardPayloadButtons
        disabled={disabled}
        pending={disabled}
        dirty={dirty}
        onReset={() => setAssetId(originalAssetId)}
        onSave={() => {
          void save();
        }}
      />
    </div>
  );
}

export type BoardObjectPayloadEditorProps = {
  familyId: string;
  object: BoardObjectView;
  members: readonly BoardMemberOption[];
  disabled: boolean;
  onSubmit: PayloadSubmit;
  onReplaceMedia?: (object: BoardImageObjectView, mediaId: string) => Promise<boolean>;
};

/** Chooses the type-specific edit form for the selected object. */
export function BoardObjectPayloadEditor({
  familyId,
  object,
  members,
  disabled,
  onSubmit,
  onReplaceMedia,
}: BoardObjectPayloadEditorProps) {
  return object.type === "image" ? (
    <BoardImagePayloadForm
      familyId={familyId}
      object={object}
      disabled={disabled}
      onSubmit={onSubmit}
      onReplaceMedia={onReplaceMedia}
    />
  ) : object.type === "text" ? (
    <BoardTextPayloadForm object={object} disabled={disabled} onSubmit={onSubmit} />
  ) : object.type === "sticky" ? (
    <BoardStickyPayloadForm object={object} disabled={disabled} onSubmit={onSubmit} />
  ) : object.type === "member_tag" ? (
    <BoardMemberTagPayloadForm
      object={object}
      members={members}
      disabled={disabled}
      onSubmit={onSubmit}
    />
  ) : (
    <BoardStickerPayloadForm object={object} disabled={disabled} onSubmit={onSubmit} />
  );
}
