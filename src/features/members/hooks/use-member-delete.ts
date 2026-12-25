"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_DELETION_CONTENT } from "../constants/member-deletion-content";
import { requestDeleteMember } from "../utils/request-delete-member";

export type UseMemberDeleteParams = {
  familyId: string;
  memberId: string;
  treeRevision: number;
};

/**
 * Client state for soft-deleting the current profile member. The server
 * re-checks graph.manage, treeRevision, and tree-root references before delete;
 * success redirects to the members list with a status notice.
 */
export function useMemberDelete(params: UseMemberDeleteParams) {
  const { familyId, memberId, treeRevision } = params;
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [treeRootBlocked, setTreeRootBlocked] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const content = MEMBER_DELETION_CONTENT;
  const fieldsLocked = busy || isRefreshing || conflict;

  function openConfirm(): void {
    setConfirming(true);
    setErrorMessage(null);
    setConflict(false);
    setTreeRootBlocked(false);
  }

  function cancelConfirm(): void {
    if (busy) return;
    setConfirming(false);
    setErrorMessage(null);
    setConflict(false);
    setTreeRootBlocked(false);
  }

  async function confirmDelete(): Promise<void> {
    setBusy(true);
    setErrorMessage(null);
    setConflict(false);
    setTreeRootBlocked(false);
    const result = await requestDeleteMember({
      familyId,
      memberId,
      input: { confirm: true, expectedTreeRevision: treeRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (result.ok) {
      router.push(`/families/${encodeURIComponent(familyId)}/members?memberDeleted=1`);
      router.refresh();
      return;
    }
    setBusy(false);
    if (result.error.code === "REVISION_CONFLICT") {
      setConflict(true);
      setErrorMessage(content.conflictDescription);
      return;
    }
    if (result.error.code === "MEMBER_IS_TREE_ROOT") {
      setTreeRootBlocked(true);
      setErrorMessage(formatApiErrorNotice(result.error));
      return;
    }
    setErrorMessage(formatApiErrorNotice(result.error));
  }

  function refreshLatest(): void {
    setConflict(false);
    setErrorMessage(null);
    startRefresh(() => {
      router.refresh();
    });
  }

  const mascotState: AtteeMascotState = busy
    ? "saving"
    : isRefreshing
      ? "searching"
      : errorMessage
        ? "error"
        : confirming
          ? "searching"
          : "idle";

  return {
    confirming,
    busy,
    errorMessage,
    conflict,
    treeRootBlocked,
    isRefreshing,
    fieldsLocked,
    mascotState,
    openConfirm,
    cancelConfirm,
    confirmDelete,
    refreshLatest,
  };
}
