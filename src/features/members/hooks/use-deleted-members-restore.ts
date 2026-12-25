"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_DELETION_CONTENT } from "../constants/member-deletion-content";
import type { DeletedMemberRestoreItem } from "../types";
import { requestRestoreMember } from "../utils/request-restore-member";

export type UseDeletedMembersRestoreParams = {
  familyId: string;
  treeRevision: number;
  initialDeletedMembers: readonly DeletedMemberRestoreItem[];
};

type DeletedMembersSnapshot = {
  treeRevision: number;
  deletedMembers: readonly DeletedMemberRestoreItem[];
};

/**
 * Client state for blind-restoring soft-deleted members from the directory.
 * Only metadata (member id + deleted date) is held or shown; the server checks
 * restore permission, 30-day window, and treeRevision.
 */
export function useDeletedMembersRestore(params: UseDeletedMembersRestoreParams) {
  const { familyId, treeRevision, initialDeletedMembers } = params;
  const router = useRouter();
  const content = MEMBER_DELETION_CONTENT;
  const [local, setLocal] = useState<DeletedMembersSnapshot>(() => ({
    treeRevision,
    deletedMembers: initialDeletedMembers,
  }));
  const view: DeletedMembersSnapshot =
    treeRevision >= local.treeRevision
      ? { treeRevision, deletedMembers: initialDeletedMembers }
      : local;
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const fieldsLocked = busyMemberId !== null || isRefreshing || conflict;

  async function restore(memberId: string): Promise<void> {
    setBusyMemberId(memberId);
    setErrorMessage(null);
    setConflict(false);
    setNotice(null);
    const result = await requestRestoreMember({
      familyId,
      memberId,
      input: { expectedTreeRevision: view.treeRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (result.ok) {
      setLocal({
        treeRevision: result.data.treeRevision,
        deletedMembers: view.deletedMembers.filter((item) => item.memberId !== memberId),
      });
      setBusyMemberId(null);
      setNotice(content.restoredNotice);
      router.refresh();
      return;
    }
    setBusyMemberId(null);
    if (result.error.code === "REVISION_CONFLICT") {
      setConflict(true);
      setErrorMessage(content.conflictDescription);
      return;
    }
    setErrorMessage(formatApiErrorNotice(result.error));
  }

  function refreshLatest(): void {
    setConflict(false);
    setErrorMessage(null);
    setNotice(null);
    startRefresh(() => {
      router.refresh();
    });
  }

  return {
    deletedMembers: view.deletedMembers,
    busyMemberId,
    errorMessage,
    conflict,
    notice,
    isRefreshing,
    fieldsLocked,
    restore,
    refreshLatest,
  };
}
