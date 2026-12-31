"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { GROUP_TREE_ROOT_CONTENT } from "../constants/group-tree-root-content";
import { requestSetGroupTreeRoot } from "../utils/request-set-group-tree-root";

export function useGroupTreeRootForm(params: {
  familyId: string;
  groupId: string;
  initialTreeRevision: number;
  initialRootMemberIds: readonly string[];
  canManage: boolean;
}) {
  const { familyId, groupId, initialTreeRevision, initialRootMemberIds, canManage } = params;
  const [treeRevision, setTreeRevision] = useState(initialTreeRevision);
  const [savedRootMemberIds, setSavedRootMemberIds] =
    useState<readonly string[]>(initialRootMemberIds);
  const [primaryMemberId, setPrimaryMemberId] = useState(initialRootMemberIds[0] ?? "");
  const [secondaryMemberId, setSecondaryMemberId] = useState(initialRootMemberIds[1] ?? "");
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function submit(): Promise<void> {
    if (!canManage || saving || conflict) return;
    setNotice(null);
    setError(null);
    setFieldError(null);
    if (primaryMemberId.length === 0) {
      setFieldError(GROUP_TREE_ROOT_CONTENT.validationPrimaryRequired);
      return;
    }
    if (secondaryMemberId.length > 0 && secondaryMemberId === primaryMemberId) {
      setFieldError(GROUP_TREE_ROOT_CONTENT.validationDuplicate);
      return;
    }
    const memberIds =
      secondaryMemberId.length > 0 ? [primaryMemberId, secondaryMemberId] : [primaryMemberId];
    setSaving(true);
    const envelope = await requestSetGroupTreeRoot({
      familyId,
      groupId,
      input: { memberIds, expectedTreeRevision: treeRevision },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setSaving(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setError({
        title: GROUP_TREE_ROOT_CONTENT.errorTitle,
        message: formatApiErrorNotice(envelope.error),
      });
      return;
    }
    setTreeRevision(envelope.data.treeRevision);
    setSavedRootMemberIds(envelope.data.memberIds);
    setPrimaryMemberId(envelope.data.memberIds[0] ?? "");
    setSecondaryMemberId(envelope.data.memberIds[1] ?? "");
    setNotice(GROUP_TREE_ROOT_CONTENT.successMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    treeRevision,
    savedRootMemberIds,
    primaryMemberId,
    secondaryMemberId,
    saving,
    conflict,
    notice,
    error,
    fieldError,
    setPrimaryMemberId,
    setSecondaryMemberId,
    submit,
    reloadLatest,
  };
}
