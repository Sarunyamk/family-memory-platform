"use client";

import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import {
  BOARD_OBJECT_LIMITS,
  BOARD_STICKY_BACKGROUND_PALETTE,
  BOARD_STICKY_TEXT_PALETTE,
  BOARD_TEXT_COLOR_PALETTE,
} from "@/domain/constants/board-objects";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardObjectCreate, type BoardCreateObjectKind } from "../hooks/use-board-object-create";
import type { BoardDetailView, BoardMemberOption, BoardObjectView } from "../types";
import { BoardColorField } from "./board-color-field";
import { BoardStickerOptions } from "./board-sticker-options";

const ADD_TITLES: Record<BoardCreateObjectKind, string> = {
  text: BOARDS_CONTENT.addTextTitle,
  sticky: BOARDS_CONTENT.addStickyTitle,
  member_tag: BOARDS_CONTENT.addMemberTagTitle,
  sticker: BOARDS_CONTENT.addStickerTitle,
};

const ADD_SUBMIT_LABELS: Record<BoardCreateObjectKind, string> = {
  text: BOARDS_CONTENT.addSubmitText,
  sticky: BOARDS_CONTENT.addSubmitSticky,
  member_tag: BOARDS_CONTENT.addSubmitMemberTag,
  sticker: BOARDS_CONTENT.addSubmitSticker,
};

export type BoardAddObjectBarProps = {
  familyId: string;
  board: BoardDetailView;
  members: readonly BoardMemberOption[];
  onCreated: (object: BoardObjectView) => void;
};

/** Active-board toolbar for adding text, sticky notes, member tags and stickers. */
export function BoardAddObjectBar({ familyId, board, members, onCreated }: BoardAddObjectBarProps) {
  const create = useBoardObjectCreate({ familyId, board, members, onCreated });
  return (
    <section
      aria-labelledby="board-add-objects-title"
      className="our-board-detail-card"
      onKeyDown={create.handleKeyDown}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3
            id="board-add-objects-title"
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {BOARDS_CONTENT.editorToolbarLabel}
          </h3>
          <p className="text-meta text-ink-2">{BOARDS_CONTENT.addImageHint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={create.openKind === "text" ? "primary" : "secondary"}
            aria-expanded={create.openKind === "text"}
            disabled={create.pending}
            onClick={() => create.toggleKind("text")}
          >
            {BOARDS_CONTENT.addTextAction}
          </Button>
          <Button
            type="button"
            variant={create.openKind === "sticky" ? "primary" : "secondary"}
            aria-expanded={create.openKind === "sticky"}
            disabled={create.pending}
            onClick={() => create.toggleKind("sticky")}
          >
            {BOARDS_CONTENT.addStickyAction}
          </Button>
          <Button
            type="button"
            variant={create.openKind === "member_tag" ? "primary" : "secondary"}
            aria-expanded={create.openKind === "member_tag"}
            disabled={create.pending || members.length === 0}
            onClick={() => create.toggleKind("member_tag")}
          >
            {BOARDS_CONTENT.addMemberTagAction}
          </Button>
          <Button
            type="button"
            variant={create.openKind === "sticker" ? "primary" : "secondary"}
            aria-expanded={create.openKind === "sticker"}
            disabled={create.pending}
            onClick={() => create.toggleKind("sticker")}
          >
            {BOARDS_CONTENT.addStickerAction}
          </Button>
        </div>
      </div>
      {create.openKind ? (
        <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-gold-soft/70 bg-background/50 p-3">
          <p className="font-serif text-label font-semibold text-foreground">
            {ADD_TITLES[create.openKind]}
          </p>
          {create.openKind === "text" ? (
            <>
              <TextAreaField
                id="board-add-text"
                label={BOARDS_CONTENT.objectTextLabel}
                placeholder={BOARDS_CONTENT.objectTextPlaceholder}
                value={create.text}
                maxLength={BOARD_OBJECT_LIMITS.textMaxLength}
                disabled={create.pending}
                onChange={(event) => create.setText(event.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <BoardColorField
                  id="board-add-text-color"
                  label={BOARDS_CONTENT.objectTextColorLabel}
                  value={create.textColor}
                  palette={BOARD_TEXT_COLOR_PALETTE}
                  disabled={create.pending}
                  onChange={create.setTextColor}
                />
                <TextField
                  id="board-add-text-font-size"
                  type="number"
                  inputMode="numeric"
                  min={BOARD_OBJECT_LIMITS.fontSizeMin}
                  max={BOARD_OBJECT_LIMITS.fontSizeMax}
                  label={BOARDS_CONTENT.objectFontSizeLabel}
                  hint={BOARDS_CONTENT.objectFontSizeHint}
                  value={create.fontSize}
                  disabled={create.pending}
                  onChange={(event) => create.setFontSize(event.target.value)}
                  containerClassName="max-w-[190px]"
                />
              </div>
            </>
          ) : null}
          {create.openKind === "sticky" ? (
            <>
              <TextAreaField
                id="board-add-sticky"
                label={BOARDS_CONTENT.objectTextLabel}
                placeholder={BOARDS_CONTENT.objectTextPlaceholder}
                value={create.stickyText}
                maxLength={BOARD_OBJECT_LIMITS.textMaxLength}
                disabled={create.pending}
                onChange={(event) => create.setStickyText(event.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <BoardColorField
                  id="board-add-sticky-background"
                  label={BOARDS_CONTENT.objectBackgroundColorLabel}
                  value={create.stickyBackground}
                  palette={BOARD_STICKY_BACKGROUND_PALETTE}
                  disabled={create.pending}
                  onChange={create.setStickyBackground}
                />
                <BoardColorField
                  id="board-add-sticky-text-color"
                  label={BOARDS_CONTENT.objectStickyTextColorLabel}
                  value={create.stickyTextColor}
                  palette={BOARD_STICKY_TEXT_PALETTE}
                  disabled={create.pending}
                  onChange={create.setStickyTextColor}
                />
              </div>
              <TextField
                id="board-add-sticky-font-size"
                type="number"
                inputMode="numeric"
                min={BOARD_OBJECT_LIMITS.fontSizeMin}
                max={BOARD_OBJECT_LIMITS.fontSizeMax}
                label={BOARDS_CONTENT.objectFontSizeLabel}
                hint={BOARDS_CONTENT.objectFontSizeHint}
                value={create.stickyFontSize}
                disabled={create.pending}
                onChange={(event) => create.setStickyFontSize(event.target.value)}
                containerClassName="max-w-[190px]"
              />
            </>
          ) : null}
          {create.openKind === "member_tag" ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="board-add-member-tag"
                className="text-label font-medium text-foreground"
              >
                {BOARDS_CONTENT.objectMemberLabel}
              </label>
              <select
                id="board-add-member-tag"
                className={TEXT_FIELD_INPUT_CLASSES}
                value={create.memberId}
                disabled={create.pending || members.length === 0}
                onChange={(event) => create.setMemberId(event.target.value)}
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
          ) : null}
          {create.openKind === "sticker" ? (
            <BoardStickerOptions
              legend={BOARDS_CONTENT.objectStickerLabel}
              value={create.stickerAssetId}
              disabled={create.pending}
              onChange={create.setStickerAssetId}
            />
          ) : null}
          {create.errorMessage ? (
            <p
              role="alert"
              className="our-notice-reveal rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
            >
              {create.errorMessage}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="primary"
              disabled={create.pending}
              onClick={create.submit}
            >
              {create.pending ? BOARDS_CONTENT.addSubmitting : ADD_SUBMIT_LABELS[create.openKind]}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={create.pending}
              onClick={create.close}
            >
              {BOARDS_CONTENT.addCancel}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
