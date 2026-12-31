"use client";

import type { KeyboardEvent, RefObject } from "react";
import { Button } from "@/components/ui/button";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";

export type MemberUnsavedChangesDialogProps = {
  open: boolean;
  partialCreate: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
  onStay: () => void;
  onLeave: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
};

/** Alertdialog shown when leaving a Member form with unsaved work. */
export function MemberUnsavedChangesDialog({
  open,
  partialCreate,
  containerRef,
  cancelRef,
  onStay,
  onLeave,
  onKeyDown,
}: MemberUnsavedChangesDialogProps) {
  const content = MEMBER_MANAGEMENT_CONTENT.draft;
  const title = partialCreate ? content.unsavedPartialTitle : content.unsavedTitle;
  const description = partialCreate
    ? content.unsavedPartialDescription
    : content.unsavedDescription;

  return open ? (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4">
      <div
        ref={containerRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="member-unsaved-dialog-title"
        aria-describedby="member-unsaved-dialog-description"
        className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-gold-soft bg-surface p-4 shadow-soft sm:p-5"
        onKeyDown={onKeyDown}
      >
        <div className="flex flex-col gap-1">
          <h2
            id="member-unsaved-dialog-title"
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {title}
          </h2>
          <p id="member-unsaved-dialog-description" className="text-meta text-ink-2">
            {description}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button ref={cancelRef} type="button" variant="primary" onClick={onStay}>
            {content.unsavedStayAction}
          </Button>
          <Button type="button" variant="secondary" onClick={onLeave}>
            {content.unsavedLeaveAction}
          </Button>
        </div>
      </div>
    </div>
  ) : null;
}
