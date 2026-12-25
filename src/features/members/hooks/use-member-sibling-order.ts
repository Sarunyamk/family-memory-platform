"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_SIBLING_ORDER_CONTENT } from "../constants/member-sibling-order-content";
import type { MemberSiblingOrderGroupView } from "../types";
import {
  applySiblingOrderToChildren,
  isSameSiblingOrder,
  moveSiblingOrderItem,
  type SiblingOrderDirection,
} from "../utils/member-sibling-order";
import { requestSetSiblingOrder } from "../utils/request-set-sibling-order";

export type UseMemberSiblingOrderParams = {
  familyId: string;
  treeRevision: number;
  groups: MemberSiblingOrderGroupView[];
};

type SiblingOrderSnapshot = {
  treeRevision: number;
  groups: MemberSiblingOrderGroupView[];
};

const content = MEMBER_SIBLING_ORDER_CONTENT;

/**
 * Client state for sibling/child display order groups. Pending moves stay
 * local per group until saved through the existing sibling-order API with
 * expectedTreeRevision + K1 key; server responses own the new order/revision.
 */
export function useMemberSiblingOrder(params: UseMemberSiblingOrderParams) {
  const { familyId, treeRevision, groups } = params;
  const router = useRouter();
  const [local, setLocal] = useState<SiblingOrderSnapshot>(() => ({
    treeRevision,
    groups: [...groups],
  }));
  const view: SiblingOrderSnapshot =
    treeRevision >= local.treeRevision ? { treeRevision, groups } : local;

  const [pendingOrders, setPendingOrders] = useState<Record<string, string[]>>({});
  const [savingGroupKey, setSavingGroupKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const busy = savingGroupKey !== null || isRefreshing;
  const fieldsLocked = busy || conflict;

  function moveChild(
    parentSetKey: string,
    memberId: string,
    direction: SiblingOrderDirection,
  ): void {
    if (fieldsLocked) return;
    const group = view.groups.find((item) => item.parentSetKey === parentSetKey);
    if (!group) return;
    const savedIds = group.childMembers.map((child) => child.memberId);
    const currentIds = pendingOrders[parentSetKey] ?? savedIds;
    const index = currentIds.indexOf(memberId);
    if (index < 0) return;
    const nextIds = moveSiblingOrderItem(currentIds, index, direction);
    if (isSameSiblingOrder(nextIds, currentIds)) return;
    setPendingOrders((previous) => {
      const next = { ...previous };
      if (isSameSiblingOrder(nextIds, savedIds)) delete next[parentSetKey];
      else next[parentSetKey] = nextIds;
      return next;
    });
    setErrorMessage(null);
    setNotice(null);
  }

  function resetGroupOrder(parentSetKey: string): void {
    if (busy) return;
    setPendingOrders((previous) => {
      const next = { ...previous };
      delete next[parentSetKey];
      return next;
    });
    setErrorMessage(null);
    setNotice(null);
  }

  async function saveGroupOrder(parentSetKey: string): Promise<void> {
    if (fieldsLocked) return;
    const group = view.groups.find((item) => item.parentSetKey === parentSetKey);
    const orderedChildMemberIds = pendingOrders[parentSetKey];
    if (!group || !orderedChildMemberIds) return;
    setSavingGroupKey(parentSetKey);
    setErrorMessage(null);
    setNotice(null);
    const envelope = await requestSetSiblingOrder({
      familyId,
      parentSetKey,
      input: { orderedChildMemberIds, expectedTreeRevision: view.treeRevision },
      idempotencyKey: crypto.randomUUID(),
    });
    if (!envelope.ok) {
      setSavingGroupKey(null);
      if (envelope.error.code === "REVISION_CONFLICT") {
        setConflict(true);
        setErrorMessage(content.conflictDescription);
        return;
      }
      if (envelope.error.code === "STATE_CONFLICT") {
        setConflict(true);
        setErrorMessage(content.groupChangedDescription);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    const data = envelope.data;
    const nextGroups = view.groups.map((item) =>
      item.parentSetKey === data.parentSetKey
        ? {
            ...item,
            childMembers: applySiblingOrderToChildren(
              item.childMembers,
              data.orderedChildMemberIds,
            ),
            storedRevision: data.revision,
          }
        : item,
    );
    setLocal({ treeRevision: data.treeRevision, groups: nextGroups });
    setPendingOrders((previous) => {
      const next = { ...previous };
      delete next[parentSetKey];
      return next;
    });
    setSavingGroupKey(null);
    setNotice(content.saveSuccess);
    router.refresh();
  }

  function refreshLatest(): void {
    setConflict(false);
    setErrorMessage(null);
    setNotice(null);
    setPendingOrders({});
    startRefresh(() => {
      router.refresh();
    });
  }

  const mascotState: AtteeMascotState = savingGroupKey
    ? "saving"
    : isRefreshing
      ? "searching"
      : conflict || errorMessage
        ? "error"
        : notice
          ? "success"
          : "idle";

  return {
    groups: view.groups,
    pendingOrders,
    savingGroupKey,
    busy,
    fieldsLocked,
    isRefreshing,
    errorMessage,
    conflict,
    notice,
    mascotState,
    moveChild,
    resetGroupOrder,
    saveGroupOrder,
    refreshLatest,
  };
}
