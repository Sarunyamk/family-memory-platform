"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MEMBER_GENERATION_CONTENT } from "../constants/member-generation-content";
import { useMemberGenerationManager } from "../hooks/use-member-generation-manager";

export type MemberGenerationManagerProps = {
  familyId: string;
  memberId: string;
  treeRevision: number;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
};

/**
 * Generation override manager for graph managers. Shows computed vs effective
 * generation and lets the user set a manual override (with conflict
 * confirmation) or return to the graph-computed generation.
 */
export function MemberGenerationManager({
  familyId,
  memberId,
  treeRevision,
  effectiveGeneration,
  computedGeneration,
  hasOverride,
  generationConflict,
}: MemberGenerationManagerProps) {
  const manager = useMemberGenerationManager({
    familyId,
    memberId,
    treeRevision,
    effectiveGeneration,
    computedGeneration,
    hasOverride,
    generationConflict,
  });
  const content = MEMBER_GENERATION_CONTENT;
  const modeTone = manager.generationConflict
    ? "warning"
    : manager.hasOverride
      ? "accent"
      : "primary";
  const modeLabel = manager.generationConflict
    ? content.modeLabels.conflict
    : manager.hasOverride
      ? content.modeLabels.override
      : content.modeLabels.computed;

  return (
    <section
      aria-labelledby="member-generation-manager-heading"
      className="flex flex-col gap-4 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2
            id="member-generation-manager-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {content.sectionTitle}
          </h2>
          <p className="text-body text-ink-2">{content.sectionDescription}</p>
        </div>
        <AtteeMascot size="sm" state={manager.mascotState} className="h-20 w-auto shrink-0" />
      </div>

      {manager.pendingConfirm ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning-soft/40 p-3 text-meta text-ink-2"
        >
          <p className="font-semibold text-foreground">{content.confirmTitle}</p>
          <p>
            {`${content.confirmDescriptionPrefix}${manager.pendingConfirm.computedGeneration}${content.confirmDescriptionMiddle}${manager.pendingConfirm.overrideValue}${content.confirmDescriptionSuffix}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={manager.busy}
              onClick={() => {
                void manager.confirmPendingOverride();
              }}
            >
              {content.confirmAction}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={manager.busy}
              onClick={manager.cancelPendingConfirm}
            >
              {content.cancelAction}
            </Button>
          </div>
        </div>
      ) : null}

      {manager.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-start justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft/50 p-3 text-meta text-danger"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="font-semibold">
              {manager.conflict ? content.conflictTitle : content.errorTitle}
            </p>
            <p>{manager.errorMessage}</p>
          </div>
          {manager.conflict ? (
            <Button
              type="button"
              variant="secondary"
              disabled={manager.isRefreshing}
              onClick={manager.refreshLatest}
            >
              {manager.isRefreshing ? content.loadingLatest : content.refreshLatest}
            </Button>
          ) : null}
        </div>
      ) : null}

      {manager.notice ? (
        <p
          role="status"
          aria-live="polite"
          className="our-notice-reveal rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {manager.notice}
        </p>
      ) : null}

      <div className="grid gap-3 rounded-2xl border border-gold-soft/60 bg-background/40 p-3 sm:grid-cols-2">
        <div className="flex flex-col gap-0.5">
          <p className="text-meta text-muted">{content.effectiveLabel}</p>
          <p className="font-serif text-h3 font-semibold text-foreground">
            {`${content.generationPrefix}${manager.effectiveGeneration}`}
          </p>
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="text-meta text-muted">{content.computedLabel}</p>
          <p className="font-serif text-h3 font-semibold text-foreground">
            {`${content.generationPrefix}${manager.computedGeneration}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Badge tone={modeTone}>{modeLabel}</Badge>
          {manager.generationConflict ? (
            <span className="text-meta text-ink-2">
              {`${content.conflictHintPrefix}${manager.computedGeneration}${content.conflictHintSuffix}`}
            </span>
          ) : null}
        </div>
      </div>

      <form
        className="flex flex-col gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void manager.submitOverride();
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <TextField
            id="member-generation-override-input"
            label={content.inputLabel}
            placeholder={content.inputPlaceholder}
            hint={content.inputHint}
            inputMode="numeric"
            autoComplete="off"
            value={manager.overrideInput}
            error={manager.inputError ?? undefined}
            disabled={manager.fieldsLocked}
            containerClassName="flex-1"
            onChange={(event) => manager.updateOverrideInput(event.target.value)}
          />
          <Button type="submit" disabled={manager.fieldsLocked} className="sm:mt-7">
            {manager.busyAction === "override" ? content.savingAction : content.saveOverrideAction}
          </Button>
        </div>
        {manager.hasOverride ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={manager.fieldsLocked}
              onClick={() => {
                void manager.submitComputed();
              }}
            >
              {manager.busyAction === "computed" ? content.savingAction : content.useComputedAction}
            </Button>
          </div>
        ) : null}
      </form>
    </section>
  );
}
