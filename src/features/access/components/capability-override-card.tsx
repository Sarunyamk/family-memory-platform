"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import {
  ACCESS_CONTENT,
  CAPABILITY_LABELS,
  CAPABILITY_SCOPE_LABELS,
  OVERRIDE_EFFECT_SHORT_LABELS,
} from "../constants/access-content";
import { useDeleteCapabilityOverride } from "../hooks/use-delete-capability-override";
import type { CapabilityOverrideView, DeleteCapabilityOverrideResult } from "../types";

export function CapabilityOverrideCard({
  override,
  targetUsername,
  groupName,
  updatedByUsername,
  authorizationRevision,
  onDelete,
  onDeleted,
}: {
  override: CapabilityOverrideView;
  targetUsername: string;
  groupName: string | null;
  updatedByUsername: string;
  authorizationRevision: number;
  onDelete: (
    overrideId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DeleteCapabilityOverrideResult>>;
  onDeleted: () => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const remove = useDeleteCapabilityOverride({
    overrideId: override.overrideId,
    authorizationRevision,
    onDelete,
    onDeleted,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const effect = OVERRIDE_EFFECT_SHORT_LABELS[override.effect];
  const scopeLabel =
    override.scope === "group"
      ? `${CAPABILITY_SCOPE_LABELS.group}: ${groupName ?? override.groupId ?? ""}`
      : CAPABILITY_SCOPE_LABELS.family;
  const titleId = `access-override-delete-title-${override.overrideId}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-serif text-label font-semibold text-foreground">
          {`${CAPABILITY_LABELS[override.capability]} (${override.capability})`}
        </h3>
        <Badge tone={effect.tone}>{effect.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-muted">{ACCESS_CONTENT.overrideTargetPrefix.trim()}</dt>
        <dd className="break-all text-ink-2">{targetUsername}</dd>
        <dt className="font-medium text-muted">{ACCESS_CONTENT.overrideScopePrefix.trim()}</dt>
        <dd className="break-words text-ink-2">{scopeLabel}</dd>
        {override.reason ? (
          <>
            <dt className="font-medium text-muted">{ACCESS_CONTENT.overrideReasonPrefix.trim()}</dt>
            <dd className="break-words text-ink-2">{override.reason}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{ACCESS_CONTENT.overrideUpdatedByPrefix.trim()}</dt>
        <dd className="break-all text-ink-2">{updatedByUsername}</dd>
      </dl>
      {remove.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {ACCESS_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{ACCESS_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={remove.reloadLatest}>
              {ACCESS_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {remove.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{ACCESS_CONTENT.overrideDeleteErrorTitle}</p>
          <p>{remove.errorMessage}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          ref={triggerRef}
          type="button"
          variant="danger"
          disabled={remove.pending || remove.conflict}
          onClick={remove.openConfirm}
        >
          {ACCESS_CONTENT.overrideDeleteLabel}
        </Button>
      </div>
      {remove.confirming ? (
        <div
          ref={confirmRef}
          role="alertdialog"
          aria-labelledby={titleId}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={remove.confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p id={titleId} className="font-serif text-label font-semibold text-foreground">
              {ACCESS_CONTENT.overrideDeleteConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">
              {ACCESS_CONTENT.overrideDeleteConfirmDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              disabled={remove.isDeleting}
              onClick={() => {
                void remove.confirmDelete();
              }}
            >
              {remove.isDeleting
                ? ACCESS_CONTENT.overrideDeleteWorkingLabel
                : ACCESS_CONTENT.overrideDeleteConfirmActionLabel}
            </Button>
            <Button
              ref={cancelRef}
              type="button"
              variant="secondary"
              disabled={remove.isDeleting}
              onClick={remove.closeConfirm}
            >
              {ACCESS_CONTENT.overrideDeleteDismissLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
