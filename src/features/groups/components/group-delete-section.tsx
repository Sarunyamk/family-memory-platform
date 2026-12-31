"use client";

import { useRef, useState } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GROUP_MEMBERS_CONTENT } from "../constants/group-members-content";

export function GroupDeleteSection({
  groupName,
  busy,
  conflict,
  onDelete,
}: {
  groupName: string;
  busy: boolean;
  conflict: boolean;
  onDelete: () => Promise<boolean>;
}) {
  const [confirming, setConfirming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isDeleting = busy && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isDeleting,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });

  async function confirmDelete(): Promise<void> {
    const success = await onDelete();
    return success ? undefined : setConfirming(false);
  }

  return (
    <Card className="border-danger/30">
      <CardHeader>
        <CardTitle as="h2">{GROUP_MEMBERS_CONTENT.deleteSectionTitle}</CardTitle>
        <CardDescription>{GROUP_MEMBERS_CONTENT.deleteSectionDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            ref={triggerRef}
            type="button"
            variant="danger"
            disabled={busy || conflict}
            onClick={() => setConfirming(true)}
          >
            {GROUP_MEMBERS_CONTENT.deleteTriggerLabel}
          </Button>
        </div>
        {confirming ? (
          <div
            ref={confirmRef}
            role="alertdialog"
            aria-labelledby="group-delete-confirm-title"
            className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
            onKeyDown={confirmDialogKeyDown}
          >
            <div className="flex flex-col gap-1">
              <p
                id="group-delete-confirm-title"
                className="font-serif text-label font-semibold text-foreground"
              >
                {GROUP_MEMBERS_CONTENT.deleteConfirmTitle}
              </p>
              <p className="text-meta text-ink-2">
                {`${GROUP_MEMBERS_CONTENT.deleteConfirmDescriptionPrefix}${groupName}${GROUP_MEMBERS_CONTENT.deleteConfirmDescriptionSuffix}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={isDeleting}
                onClick={() => {
                  void confirmDelete();
                }}
              >
                {isDeleting
                  ? GROUP_MEMBERS_CONTENT.deleteWorkingLabel
                  : GROUP_MEMBERS_CONTENT.deleteConfirmActionLabel}
              </Button>
              <Button
                ref={cancelRef}
                type="button"
                variant="secondary"
                disabled={isDeleting}
                onClick={() => setConfirming(false)}
              >
                {GROUP_MEMBERS_CONTENT.deleteCancelLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
