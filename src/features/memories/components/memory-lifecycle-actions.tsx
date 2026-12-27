"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import {
  MEMORIES_CONTENT,
  MEMORY_LIFECYCLE_ACTIONS_BY_STATUS,
  MEMORY_LIFECYCLE_CONFIRM,
  MEMORY_LIFECYCLE_LABEL,
} from "../constants/memories-content";
import { useMemoryLifecycleActions } from "../hooks/use-memory-lifecycle-actions";
import { shouldShowMemoryFoundMascot } from "../utils/memory-found-notice";

export type MemoryLifecycleActionsProps = {
  familyId: string;
  memoryId: string;
  status: "draft" | "published" | "archived";
  draftRevision: number;
  statusRevision: number;
};

export function MemoryLifecycleActions({
  familyId,
  memoryId,
  status,
  draftRevision,
  statusRevision,
}: MemoryLifecycleActionsProps) {
  const actions = useMemoryLifecycleActions({
    familyId,
    memoryId,
    draftRevision,
    statusRevision,
  });
  const availableActions = MEMORY_LIFECYCLE_ACTIONS_BY_STATUS[status];
  const confirmCopy = actions.confirmAction
    ? MEMORY_LIFECYCLE_CONFIRM[actions.confirmAction]
    : undefined;
  const isWorking = actions.pendingAction !== null;
  const showMemoryFound = shouldShowMemoryFoundMascot({
    noticeMessage: actions.noticeMessage,
    noticeAction: actions.noticeAction,
  });

  return (
    <section
      aria-labelledby="memory-lifecycle-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft sm:p-5"
    >
      <h2
        id="memory-lifecycle-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        {MEMORIES_CONTENT.lifecycleTitle}
      </h2>
      {actions.noticeMessage ? (
        <div
          role="status"
          className="our-notice-reveal flex flex-wrap items-center gap-3 rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {showMemoryFound ? (
            <AtteeMascot size="sm" state="memoryFound" className="shrink-0" />
          ) : null}
          <p className="min-w-0 flex-1">{actions.noticeMessage}</p>
        </div>
      ) : null}
      {actions.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger-soft/40 px-3 py-2.5"
        >
          <p className="text-meta font-medium text-danger">
            {`${MEMORIES_CONTENT.lifecycleErrorPrefix}${actions.errorMessage}`}
          </p>
          <Button type="button" variant="secondary" onClick={actions.refreshLatest}>
            {MEMORIES_CONTENT.lifecycleRefresh}
          </Button>
        </div>
      ) : null}
      {confirmCopy && actions.confirmAction ? (
        <div
          role="alertdialog"
          aria-labelledby="memory-lifecycle-confirm-title"
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/40 p-3"
        >
          <div className="flex flex-col gap-1">
            <p
              id="memory-lifecycle-confirm-title"
              className="font-serif text-h3 font-semibold text-foreground"
            >
              {confirmCopy.title}
            </p>
            <p className="text-meta text-ink-2">{confirmCopy.description}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant={actions.confirmAction === "delete" ? "danger" : "primary"}
              disabled={isWorking}
              onClick={actions.confirmPending}
            >
              {isWorking ? MEMORIES_CONTENT.lifecycleWorking : confirmCopy.confirmLabel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isWorking}
              onClick={actions.cancelConfirm}
            >
              {MEMORIES_CONTENT.lifecycleCancel}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {availableActions.map((action) => (
            <Button
              key={action}
              type="button"
              variant={
                action === "delete" ? "danger" : action === "publish" ? "primary" : "secondary"
              }
              disabled={isWorking}
              onClick={() => actions.requestAction(action)}
            >
              {isWorking && actions.pendingAction === action
                ? MEMORIES_CONTENT.lifecycleWorking
                : MEMORY_LIFECYCLE_LABEL[action]}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
