"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import {
  CAPABILITIES,
  CAPABILITY_SCOPES,
  type CapabilityName,
  type CapabilityScopeName,
  type OverrideEffectName,
} from "@/domain/constants/capabilities";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCESS_CONTENT } from "../constants/access-content";
import type {
  AccessGroupOption,
  AccessMember,
  CapabilityOverrideInput,
  SetCapabilityOverrideResult,
} from "../types";

export function useCapabilityOverrideForm(params: {
  target: AccessMember | null;
  groups: readonly AccessGroupOption[];
  authorizationRevision: number;
  onSetOverride: (
    userId: string,
    input: CapabilityOverrideInput,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<SetCapabilityOverrideResult>>;
}) {
  const { target, groups, authorizationRevision, onSetOverride } = params;
  const [capability, setCapability] = useState<CapabilityName>(CAPABILITIES[0]);
  const [scope, setScope] = useState<CapabilityScopeName>("family");
  const [groupId, setGroupId] = useState("");
  const [effect, setEffect] = useState<OverrideEffectName>("allow");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const allowedScopes: readonly CapabilityScopeName[] = CAPABILITY_SCOPES[capability];
  const effectiveScope: CapabilityScopeName = allowedScopes.includes(scope) ? scope : "family";
  const eligibleGroups = target
    ? groups.filter((group) => group.memberUserIds.includes(target.userId))
    : [];
  const effectiveGroupId = eligibleGroups.some((group) => group.groupId === groupId)
    ? groupId
    : (eligibleGroups[0]?.groupId ?? "");

  async function submit(): Promise<void> {
    if (pending) return;
    setFieldError(null);
    setErrorMessage(null);
    setConflict(false);
    setSuccessMessage(null);
    if (!target) {
      setFieldError(ACCESS_CONTENT.overrideValidation.targetRequired);
      return;
    }
    if (effectiveScope === "group" && effectiveGroupId.length === 0) {
      setFieldError(ACCESS_CONTENT.overrideValidation.groupRequired);
      return;
    }
    const trimmedReason = reason.trim();
    if (trimmedReason.length > 300) {
      setFieldError(ACCESS_CONTENT.overrideValidation.reasonTooLong);
      return;
    }
    setPending(true);
    const envelope = await onSetOverride(
      target.userId,
      {
        capability,
        scope: effectiveScope,
        ...(effectiveScope === "group" ? { groupId: effectiveGroupId } : {}),
        effect,
        ...(trimmedReason.length > 0 ? { reason: trimmedReason } : {}),
      },
      authorizationRevision,
    );
    setPending(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setReason("");
    setSuccessMessage(ACCESS_CONTENT.overrideSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    capability,
    setCapability,
    scope: effectiveScope,
    setScope,
    allowedScopes,
    groupId: effectiveGroupId,
    setGroupId,
    eligibleGroups,
    effect,
    setEffect,
    reason,
    setReason,
    pending,
    fieldError,
    errorMessage,
    conflict,
    successMessage,
    submit,
    reloadLatest,
  };
}
