"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_CUSTODY_CONTENT } from "../constants/member-custody-content";
import type {
  MemberCustodyData,
  MemberCustodyUser,
  MemberHelperApiItem,
  MemberHelperView,
} from "../types";
import {
  formatCustodyUserFallback,
  resolveConfirmHelperSelection,
} from "../utils/member-custody-form";
import { requestAddMemberHelper } from "../utils/request-add-member-helper";
import { requestConfirmMemberHelpers } from "../utils/request-confirm-member-helpers";
import { requestRemoveMemberHelper } from "../utils/request-remove-member-helper";
import { requestSetMemberCustodian } from "../utils/request-set-member-custodian";

export type UseMemberCustodyManagerParams = {
  familyId: string;
  memberId: string;
  custody: MemberCustodyData;
};

type CustodySnapshot = {
  custodyRevision: number;
  helpers: MemberHelperView[];
  custodian: MemberCustodyUser | null;
};

type CustodyBusyAction = "add" | "remove" | "confirm" | "custodian" | null;

const content = MEMBER_CUSTODY_CONTENT;

/**
 * Client state for profile helpers and pre-owner custodian management. The
 * server re-checks role access, custodyRevision, and target user eligibility;
 * refresh re-syncs the snapshot after conflicts or successful mutations.
 */
export function useMemberCustodyManager(params: UseMemberCustodyManagerParams) {
  const { familyId, memberId, custody } = params;
  const router = useRouter();
  const [local, setLocal] = useState<CustodySnapshot>(() => ({
    custodyRevision: custody.custodyRevision,
    helpers: custody.helpers,
    custodian: custody.custodian,
  }));
  const view: CustodySnapshot =
    custody.custodyRevision >= local.custodyRevision
      ? {
          custodyRevision: custody.custodyRevision,
          helpers: custody.helpers,
          custodian: custody.custodian,
        }
      : local;

  const [addUserId, setAddUserId] = useState("");
  const [custodianUserId, setCustodianUserId] = useState("");
  const [pendingRemoveUserId, setPendingRemoveUserId] = useState<string | null>(null);
  const [confirmOverrides, setConfirmOverrides] = useState<Record<string, boolean>>({});
  const [busyAction, setBusyAction] = useState<CustodyBusyAction>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const busy = busyAction !== null || isRefreshing;
  const fieldsLocked = busy || conflict;
  const pendingRemoveHelper = pendingRemoveUserId
    ? (view.helpers.find((helper) => helper.userId === pendingRemoveUserId) ?? null)
    : null;

  function findDirectoryUser(userId: string): MemberCustodyUser | null {
    return (
      custody.familyUsers.find((user) => user.userId === userId) ??
      view.helpers.find((helper) => helper.userId === userId) ??
      (view.custodian?.userId === userId ? view.custodian : null)
    );
  }

  function mapHelperFromApi(item: MemberHelperApiItem): MemberHelperView {
    const directoryUser = findDirectoryUser(item.userId);
    return {
      userId: item.userId,
      username: item.username,
      displayName:
        directoryUser?.displayName ?? item.username ?? formatCustodyUserFallback(item.userId),
      status: item.status,
      confirmedAt: item.confirmedAt,
      userStatus: item.userStatus,
    };
  }

  function handleFailure(code: string, message: string): void {
    setBusyAction(null);
    if (code === "REVISION_CONFLICT") {
      setConflict(true);
      setErrorMessage(content.conflictDescription);
      return;
    }
    setErrorMessage(message);
  }

  function updateAddUserId(value: string): void {
    setAddUserId(value);
    setErrorMessage(null);
    setNotice(null);
  }

  function updateCustodianUserId(value: string): void {
    setCustodianUserId(value);
    setErrorMessage(null);
    setNotice(null);
  }

  function openRemoveConfirm(helper: MemberHelperView): void {
    setPendingRemoveUserId(helper.userId);
    setErrorMessage(null);
    setNotice(null);
  }

  function cancelRemoveConfirm(): void {
    if (busy) return;
    setPendingRemoveUserId(null);
  }

  function toggleConfirmHelper(userId: string): void {
    const helper = view.helpers.find((item) => item.userId === userId);
    setConfirmOverrides((previous) => {
      const current = previous[userId] ?? helper?.status === "active";
      return { ...previous, [userId]: !current };
    });
    setErrorMessage(null);
    setNotice(null);
  }

  async function submitAddHelper(): Promise<void> {
    if (!addUserId || fieldsLocked) return;
    const candidate = custody.familyUsers.find((user) => user.userId === addUserId) ?? null;
    setBusyAction("add");
    setErrorMessage(null);
    setPendingRemoveUserId(null);
    setNotice(null);
    const envelope = await requestAddMemberHelper({
      familyId,
      memberId,
      input: { userId: addUserId, expectedCustodyRevision: view.custodyRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!envelope.ok) {
      handleFailure(envelope.error.code, formatApiErrorNotice(envelope.error));
      return;
    }
    const data = envelope.data;
    const existing = view.helpers.find((helper) => helper.userId === data.userId);
    const displayName =
      candidate?.displayName ?? existing?.displayName ?? formatCustodyUserFallback(data.userId);
    const nextHelpers: MemberHelperView[] = existing
      ? view.helpers.map((helper) =>
          helper.userId === data.userId
            ? { ...helper, status: data.status, confirmedAt: data.confirmedAt }
            : helper,
        )
      : [
          ...view.helpers,
          {
            userId: data.userId,
            username: candidate?.username ?? null,
            displayName,
            status: data.status,
            confirmedAt: data.confirmedAt,
            userStatus: "active",
          },
        ];
    setLocal({
      custodyRevision: data.custodyRevision,
      helpers: nextHelpers,
      custodian: view.custodian,
    });
    setAddUserId("");
    setConfirmOverrides({});
    setBusyAction(null);
    setNotice(`${content.addHelperSuccessPrefix}${displayName}`);
    router.refresh();
  }

  async function confirmRemoveHelper(): Promise<void> {
    if (!pendingRemoveHelper || fieldsLocked) return;
    const target = pendingRemoveHelper;
    setBusyAction("remove");
    setErrorMessage(null);
    setNotice(null);
    const envelope = await requestRemoveMemberHelper({
      familyId,
      memberId,
      userId: target.userId,
      input: { expectedCustodyRevision: view.custodyRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!envelope.ok) {
      setPendingRemoveUserId(null);
      handleFailure(envelope.error.code, formatApiErrorNotice(envelope.error));
      return;
    }
    const data = envelope.data;
    setLocal({
      custodyRevision: data.custodyRevision,
      helpers: view.helpers.filter((helper) => helper.userId !== target.userId),
      custodian: view.custodian,
    });
    setPendingRemoveUserId(null);
    setConfirmOverrides({});
    setBusyAction(null);
    setNotice(`${content.removeSuccessPrefix}${target.displayName}`);
    router.refresh();
  }

  async function submitConfirmHelpers(): Promise<void> {
    if (fieldsLocked) return;
    const activeHelperUserIds = resolveConfirmHelperSelection(view.helpers, confirmOverrides);
    setBusyAction("confirm");
    setErrorMessage(null);
    setNotice(null);
    const envelope = await requestConfirmMemberHelpers({
      familyId,
      memberId,
      input: { activeHelperUserIds, expectedCustodyRevision: view.custodyRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!envelope.ok) {
      handleFailure(envelope.error.code, formatApiErrorNotice(envelope.error));
      return;
    }
    const data = envelope.data;
    setLocal({
      custodyRevision: data.custodyRevision,
      helpers: data.helpers.map(mapHelperFromApi),
      custodian: view.custodian,
    });
    setConfirmOverrides({});
    setBusyAction(null);
    setNotice(content.confirmHelpersSuccess);
    router.refresh();
  }

  async function submitCustodian(): Promise<void> {
    if (!custodianUserId || fieldsLocked) return;
    const candidate = custody.familyUsers.find((user) => user.userId === custodianUserId) ?? null;
    setBusyAction("custodian");
    setErrorMessage(null);
    setNotice(null);
    const envelope = await requestSetMemberCustodian({
      familyId,
      memberId,
      input: { userId: custodianUserId, expectedCustodyRevision: view.custodyRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!envelope.ok) {
      handleFailure(envelope.error.code, formatApiErrorNotice(envelope.error));
      return;
    }
    const data = envelope.data;
    const nextCustodian: MemberCustodyUser = candidate ?? {
      userId: data.custodianUserId,
      username: null,
      displayName: formatCustodyUserFallback(data.custodianUserId),
    };
    setLocal({
      custodyRevision: data.custodyRevision,
      helpers: view.helpers,
      custodian: nextCustodian,
    });
    setCustodianUserId("");
    setBusyAction(null);
    setNotice(`${content.custodianSuccessPrefix}${nextCustodian.displayName}`);
    router.refresh();
  }

  function refreshLatest(): void {
    setConflict(false);
    setErrorMessage(null);
    setNotice(null);
    startRefresh(() => {
      router.refresh();
    });
  }

  const mascotState: AtteeMascotState = busyAction
    ? "saving"
    : isRefreshing
      ? "searching"
      : conflict || errorMessage
        ? "error"
        : pendingRemoveHelper
          ? "searching"
          : notice
            ? "success"
            : "idle";

  return {
    custodyRevision: view.custodyRevision,
    helpers: view.helpers,
    custodian: view.custodian,
    addUserId,
    custodianUserId,
    pendingRemoveHelper,
    confirmOverrides,
    busyAction,
    busy,
    fieldsLocked,
    isRefreshing,
    errorMessage,
    conflict,
    notice,
    mascotState,
    updateAddUserId,
    updateCustodianUserId,
    openRemoveConfirm,
    cancelRemoveConfirm,
    confirmRemoveHelper,
    toggleConfirmHelper,
    submitAddHelper,
    submitConfirmHelpers,
    submitCustodian,
    refreshLatest,
  };
}
