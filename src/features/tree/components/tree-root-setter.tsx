"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeRootCandidate } from "../types";
import { requestSetTreeRoot } from "../utils/request-set-tree-root";
import { validateTreeRootSelection } from "../utils/validate-tree-root-selection";
import { TreeSavedNotice } from "./tree-saved-notice";

export type TreeRootSetterProps = {
  familyId: string;
  groupId: string | null;
  treeRevision: number;
  candidates: readonly TreeRootCandidate[];
  currentRootMemberIds: readonly string[];
  onSaved: () => void;
};

function formatCandidateLabel(candidate: TreeRootCandidate): string {
  const aliasPart = candidate.alias ? ` (${candidate.alias})` : "";
  return `${candidate.nickname}${aliasPart} · ${TREE_CONTENT.generationOptionPrefix}${candidate.effectiveGeneration}`;
}

/**
 * Root selection form for users with `tree.root.manage`. The server remains
 * authoritative for capability, member activity, idempotency, and revision.
 */
export function TreeRootSetter({
  familyId,
  groupId,
  treeRevision,
  candidates,
  currentRootMemberIds,
  onSaved,
}: TreeRootSetterProps) {
  const [firstMemberId, setFirstMemberId] = useState(currentRootMemberIds[0] ?? "");
  const [secondMemberId, setSecondMemberId] = useState(currentRootMemberIds[1] ?? "");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const candidateIds = candidates.map((candidate) => candidate.memberId);

  function finishSaved(): void {
    setSavedNotice(TREE_CONTENT.rootSavedNotice);
    onSaved();
  }

  function finishFailed(message: string): void {
    setErrorMessage(message);
    setSavedNotice(null);
  }

  function showValidationError(message: string): void {
    setErrorMessage(message);
    setSavedNotice(null);
  }

  async function saveRoot(memberIds: readonly string[]): Promise<void> {
    setPending(true);
    setErrorMessage(null);
    setSavedNotice(null);
    const envelope = await requestSetTreeRoot({
      familyId,
      groupId,
      memberIds,
      expectedTreeRevision: treeRevision,
      idempotencyKey: crypto.randomUUID(),
    });
    setPending(false);
    const finish = envelope.ok
      ? finishSaved
      : () => finishFailed(formatApiErrorNotice(envelope.error));
    finish();
  }

  function handleSubmit(): void {
    const validation = validateTreeRootSelection({
      firstMemberId,
      secondMemberId,
      candidateIds,
    });
    const submit = validation.ok
      ? () => {
          void saveRoot(validation.memberIds);
        }
      : () => showValidationError(validation.message);
    submit();
  }

  return candidates.length === 0 ? (
    <p className="text-body text-muted">{TREE_CONTENT.rootEmptyCandidates}</p>
  ) : (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tree-root-first" className="text-label font-medium text-foreground">
            {TREE_CONTENT.rootFirstLabel}
          </label>
          <select
            id="tree-root-first"
            value={firstMemberId}
            disabled={pending}
            onChange={(event) => setFirstMemberId(event.target.value)}
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
          >
            <option value="">{TREE_CONTENT.rootSelectPlaceholder}</option>
            {candidates.map((candidate) => (
              <option key={candidate.memberId} value={candidate.memberId}>
                {formatCandidateLabel(candidate)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tree-root-second" className="text-label font-medium text-foreground">
            {TREE_CONTENT.rootSecondLabel}
          </label>
          <select
            id="tree-root-second"
            value={secondMemberId}
            disabled={pending}
            onChange={(event) => setSecondMemberId(event.target.value)}
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
          >
            <option value="">{TREE_CONTENT.rootNoneOptionLabel}</option>
            {candidates.map((candidate) => (
              <option key={candidate.memberId} value={candidate.memberId}>
                {formatCandidateLabel(candidate)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {errorMessage ? (
        <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
          {errorMessage}
        </p>
      ) : null}
      {savedNotice ? <TreeSavedNotice message={savedNotice} /> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? TREE_CONTENT.rootSavingLabel : TREE_CONTENT.rootSaveLabel}
        </Button>
        {errorMessage ? (
          <Button type="button" variant="secondary" onClick={onSaved}>
            {TREE_CONTENT.rootRefreshLabel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
