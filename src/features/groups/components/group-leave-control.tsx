"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GROUP_LEAVE_CONTENT } from "../constants/group-leave-content";
import { useGroupLeaveControl } from "../hooks/use-group-leave-control";

export function GroupLeaveControl({
  familyId,
  groupId,
  groupRevision,
  isOwner,
}: {
  familyId: string;
  groupId: string;
  groupRevision: number;
  isOwner: boolean;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const leave = useGroupLeaveControl({
    familyId,
    groupId,
    groupRevision,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{GROUP_LEAVE_CONTENT.sectionTitle}</CardTitle>
        <CardDescription>{GROUP_LEAVE_CONTENT.sectionDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {leave.conflict ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
          >
            <div className="flex flex-col gap-1">
              <p className="font-serif text-label font-semibold text-foreground">
                {GROUP_LEAVE_CONTENT.conflictTitle}
              </p>
              <p className="text-meta text-ink-2">{GROUP_LEAVE_CONTENT.conflictDescription}</p>
            </div>
            <div>
              <Button type="button" variant="secondary" onClick={leave.reloadLatest}>
                {GROUP_LEAVE_CONTENT.conflictReloadLabel}
              </Button>
            </div>
          </div>
        ) : null}
        {leave.errorMessage ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{GROUP_LEAVE_CONTENT.errorTitle}</p>
            <p>{leave.errorMessage}</p>
          </div>
        ) : null}
        {isOwner ? (
          <p className="text-meta text-muted">{GROUP_LEAVE_CONTENT.ownerCannotLeaveNote}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              ref={triggerRef}
              type="button"
              variant="danger"
              disabled={leave.pending || leave.conflict}
              onClick={leave.openConfirm}
            >
              {GROUP_LEAVE_CONTENT.triggerLabel}
            </Button>
          </div>
        )}
        {leave.confirming && !isOwner ? (
          <div
            ref={confirmRef}
            role="alertdialog"
            aria-labelledby="group-leave-confirm-title"
            className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
            onKeyDown={leave.confirmDialogKeyDown}
          >
            <div className="flex flex-col gap-1">
              <p
                id="group-leave-confirm-title"
                className="font-serif text-label font-semibold text-foreground"
              >
                {GROUP_LEAVE_CONTENT.confirmTitle}
              </p>
              <p className="text-meta text-ink-2">
                {`${GROUP_LEAVE_CONTENT.confirmDescriptionPrefix}${GROUP_LEAVE_CONTENT.confirmDescriptionSuffix}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={leave.isLeaving}
                onClick={() => {
                  void leave.leaveGroup();
                }}
              >
                {leave.isLeaving
                  ? GROUP_LEAVE_CONTENT.workingLabel
                  : GROUP_LEAVE_CONTENT.confirmActionLabel}
              </Button>
              <Button
                ref={cancelRef}
                type="button"
                variant="secondary"
                disabled={leave.isLeaving}
                onClick={leave.closeConfirm}
              >
                {GROUP_LEAVE_CONTENT.cancelLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
