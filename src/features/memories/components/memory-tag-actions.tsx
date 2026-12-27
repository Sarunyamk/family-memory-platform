"use client";

import { Button } from "@/components/ui/button";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { useMemoryTagActions } from "../hooks/use-memory-tag-actions";
import type { ViewerOwnedMember } from "../utils/resolve-viewer-tag-actions";

export type MemoryTagActionsProps = {
  familyId: string;
  memoryId: string;
  expectedDraftRevision: number;
  selfUntagMembers: readonly ViewerOwnedMember[];
  pendingTagConsents: readonly ViewerOwnedMember[];
};

export function MemoryTagActions({
  familyId,
  memoryId,
  expectedDraftRevision,
  selfUntagMembers,
  pendingTagConsents,
}: MemoryTagActionsProps) {
  const actions = useMemoryTagActions({ familyId, memoryId, expectedDraftRevision });
  const confirmMember = selfUntagMembers.find(
    (member) => member.memberId === actions.confirmUntagMemberId,
  );
  const isWorking = actions.pending !== null;
  const hasActions = selfUntagMembers.length > 0 || pendingTagConsents.length > 0;

  return hasActions || actions.noticeMessage ? (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-gold-pale/30 p-3 sm:p-4">
      {actions.noticeMessage ? (
        <p
          role="status"
          className="our-notice-reveal rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {actions.noticeMessage}
        </p>
      ) : null}
      {actions.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger-soft/40 px-3 py-2.5"
        >
          <p className="text-meta font-medium text-danger">
            {`${MEMORIES_CONTENT.tagActionsErrorPrefix}${actions.errorMessage}`}
          </p>
          <Button type="button" variant="secondary" onClick={actions.refreshLatest}>
            {MEMORIES_CONTENT.tagActionsRefresh}
          </Button>
        </div>
      ) : null}
      {selfUntagMembers.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-label font-medium text-foreground">
            {MEMORIES_CONTENT.tagActionsUntagTitle}
          </p>
          <p className="text-meta text-muted">{MEMORIES_CONTENT.tagActionsUntagHint}</p>
          <ul className="flex flex-wrap gap-2">
            {selfUntagMembers.map((member) => (
              <li
                key={member.memberId}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5"
              >
                <span className="text-body font-medium text-foreground">{member.nickname}</span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isWorking}
                  onClick={() => actions.requestSelfUntag(member.memberId)}
                >
                  {actions.pending?.kind === "untag" && actions.pending.memberId === member.memberId
                    ? MEMORIES_CONTENT.tagActionsUntagWorking
                    : MEMORIES_CONTENT.tagActionsUntag}
                </Button>
              </li>
            ))}
          </ul>
          {confirmMember ? (
            <div
              role="alertdialog"
              aria-labelledby="memory-tag-untag-confirm-title"
              className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/40 p-3"
            >
              <div className="flex flex-col gap-1">
                <p
                  id="memory-tag-untag-confirm-title"
                  className="font-serif text-h3 font-semibold text-foreground"
                >
                  {MEMORIES_CONTENT.tagActionsUntagConfirmTitle}
                </p>
                <p className="text-meta text-ink-2">
                  {`${MEMORIES_CONTENT.tagActionsUntagConfirmDescriptionPrefix}${confirmMember.nickname}${MEMORIES_CONTENT.tagActionsUntagConfirmDescriptionSuffix}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  disabled={isWorking}
                  onClick={actions.confirmSelfUntag}
                >
                  {MEMORIES_CONTENT.tagActionsUntagConfirm}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isWorking}
                  onClick={actions.cancelConfirm}
                >
                  {MEMORIES_CONTENT.tagActionsCancel}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      {pendingTagConsents.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-label font-medium text-foreground">
            {MEMORIES_CONTENT.tagActionsConsentTitle}
          </p>
          <p className="text-meta text-muted">{MEMORIES_CONTENT.tagActionsConsentDescription}</p>
          <div className="flex flex-wrap gap-2">
            {pendingTagConsents.map((member) => (
              <Button
                key={member.memberId}
                type="button"
                variant="primary"
                disabled={isWorking}
                onClick={() => void actions.grantConsent(member.memberId)}
              >
                {actions.pending?.kind === "consent" && actions.pending.memberId === member.memberId
                  ? MEMORIES_CONTENT.tagActionsConsentWorking
                  : `${MEMORIES_CONTENT.tagActionsConsentButton} (${member.nickname})`}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  ) : null;
}
