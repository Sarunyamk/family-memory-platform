"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AtteeMascotState } from "@/components/mascot/mascot-state";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { MEMBER_GENERATION_CONTENT } from "../constants/member-generation-content";
import type { MemberGenerationData } from "../types";
import {
  buildComputedGenerationPayload,
  buildOverrideGenerationPayload,
  parseGenerationOverride,
  readGenerationConflictDetails,
  type GenerationConflictDetails,
} from "../utils/member-generation-form";
import { requestSetMemberGeneration } from "../utils/request-set-member-generation";

export type MemberGenerationManagerParams = {
  familyId: string;
  memberId: string;
  treeRevision: number;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
};

type GenerationSnapshot = {
  treeRevision: number;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
};

const content = MEMBER_GENERATION_CONTENT;

/**
 * Client state for the graph.manage generation override controls. The server
 * remains authoritative for permissions, treeRevision, conflict confirmation,
 * and generation recalculation; refresh re-syncs the profile snapshot.
 */
export function useMemberGenerationManager(params: MemberGenerationManagerParams) {
  const {
    familyId,
    memberId,
    treeRevision,
    effectiveGeneration,
    computedGeneration,
    hasOverride,
    generationConflict,
  } = params;
  const router = useRouter();
  const [local, setLocal] = useState<GenerationSnapshot>(() => ({
    treeRevision,
    effectiveGeneration,
    computedGeneration,
    hasOverride,
    generationConflict,
  }));
  const view: GenerationSnapshot =
    treeRevision >= local.treeRevision
      ? { treeRevision, effectiveGeneration, computedGeneration, hasOverride, generationConflict }
      : local;

  const [overrideInput, setOverrideInput] = useState(() => String(effectiveGeneration));
  const [inputError, setInputError] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<GenerationConflictDetails | null>(null);
  const [busyAction, setBusyAction] = useState<"override" | "computed" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const busy = busyAction !== null || isRefreshing;
  const fieldsLocked = busy || pendingConfirm !== null || conflict;

  function updateOverrideInput(value: string): void {
    setOverrideInput(value);
    setInputError(null);
    setPendingConfirm(null);
    setErrorMessage(null);
    setConflict(false);
    setNotice(null);
  }

  function applySuccess(data: MemberGenerationData): void {
    setLocal({
      treeRevision: data.treeRevision,
      effectiveGeneration: data.effectiveGeneration,
      computedGeneration: data.computedGeneration,
      hasOverride: data.hasOverride,
      generationConflict: data.conflict,
    });
    setOverrideInput(String(data.effectiveGeneration));
    setInputError(null);
    setPendingConfirm(null);
    setBusyAction(null);
    setErrorMessage(null);
    setConflict(false);
    setNotice(data.mode === "override" ? content.successOverride : content.successComputed);
    router.refresh();
  }

  async function saveOverride(value: number, confirmConflict: boolean): Promise<void> {
    setBusyAction("override");
    setInputError(null);
    setPendingConfirm(null);
    setNotice(null);
    setErrorMessage(null);
    setConflict(false);
    const envelope = await requestSetMemberGeneration({
      familyId,
      memberId,
      input: buildOverrideGenerationPayload(String(value), view.treeRevision, confirmConflict),
      idempotencyKey: crypto.randomUUID(),
    });
    if (envelope.ok) {
      applySuccess(envelope.data);
      return;
    }
    setBusyAction(null);
    if (envelope.error.code === "CONFIRM_REQUIRED" && !confirmConflict) {
      const details = readGenerationConflictDetails(envelope.error.details);
      if (details) {
        setPendingConfirm(details);
      } else {
        setErrorMessage(content.confirmDetailsMissing);
      }
      return;
    }
    if (envelope.error.code === "REVISION_CONFLICT") {
      setConflict(true);
      setErrorMessage(content.conflictDescription);
      return;
    }
    setErrorMessage(formatApiErrorNotice(envelope.error));
  }

  async function submitOverride(): Promise<void> {
    const value = parseGenerationOverride(overrideInput);
    if (value === null) {
      setInputError(content.inputInvalid);
      setPendingConfirm(null);
      setErrorMessage(null);
      setConflict(false);
      setNotice(null);
      return;
    }
    await saveOverride(value, false);
  }

  async function submitComputed(): Promise<void> {
    setBusyAction("computed");
    setInputError(null);
    setPendingConfirm(null);
    setNotice(null);
    setErrorMessage(null);
    setConflict(false);
    const envelope = await requestSetMemberGeneration({
      familyId,
      memberId,
      input: buildComputedGenerationPayload(view.treeRevision),
      idempotencyKey: crypto.randomUUID(),
    });
    if (envelope.ok) {
      applySuccess(envelope.data);
      return;
    }
    setBusyAction(null);
    if (envelope.error.code === "REVISION_CONFLICT") {
      setConflict(true);
      setErrorMessage(content.conflictDescription);
      return;
    }
    setErrorMessage(formatApiErrorNotice(envelope.error));
  }

  async function confirmPendingOverride(): Promise<void> {
    if (!pendingConfirm) return;
    const value = pendingConfirm.overrideValue;
    setOverrideInput(String(value));
    setPendingConfirm(null);
    await saveOverride(value, true);
  }

  function cancelPendingConfirm(): void {
    setPendingConfirm(null);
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
      : conflict || errorMessage || inputError
        ? "error"
        : pendingConfirm
          ? "searching"
          : notice
            ? "success"
            : "idle";

  return {
    effectiveGeneration: view.effectiveGeneration,
    computedGeneration: view.computedGeneration,
    hasOverride: view.hasOverride,
    generationConflict: view.generationConflict,
    overrideInput,
    inputError,
    pendingConfirm,
    busyAction,
    busy,
    fieldsLocked,
    isRefreshing,
    errorMessage,
    conflict,
    notice,
    mascotState,
    updateOverrideInput,
    submitOverride,
    submitComputed,
    confirmPendingOverride,
    cancelPendingConfirm,
    refreshLatest,
  };
}
