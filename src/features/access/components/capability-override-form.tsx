"use client";

import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import {
  CAPABILITIES,
  type CapabilityName,
  type CapabilityScopeName,
  type OverrideEffectName,
} from "@/domain/constants/capabilities";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import {
  ACCESS_CONTENT,
  CAPABILITY_DESCRIPTIONS,
  CAPABILITY_LABELS,
  CAPABILITY_SCOPE_LABELS,
  OVERRIDE_EFFECT_LABELS,
} from "../constants/access-content";
import { useCapabilityOverrideForm } from "../hooks/use-capability-override-form";
import type {
  AccessGroupOption,
  AccessMember,
  CapabilityOverrideInput,
  SetCapabilityOverrideResult,
} from "../types";

export function CapabilityOverrideForm({
  target,
  groups,
  authorizationRevision,
  onSetOverride,
}: {
  target: AccessMember;
  groups: readonly AccessGroupOption[];
  authorizationRevision: number;
  onSetOverride: (
    userId: string,
    input: CapabilityOverrideInput,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<SetCapabilityOverrideResult>>;
}) {
  const form = useCapabilityOverrideForm({
    target,
    groups,
    authorizationRevision,
    onSetOverride,
  });
  const disabled = form.pending || form.conflict;
  const groupRequired = form.scope === "group" && form.eligibleGroups.length === 0;
  return (
    <form
      className="flex flex-col gap-4 rounded-lg border border-border bg-background/40 p-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
    >
      <p className="text-meta text-muted">
        {`${ACCESS_CONTENT.overrideTargetPrefix}${target.username ?? target.userId}`}
      </p>
      {form.successMessage ? (
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
        >
          {form.successMessage}
        </p>
      ) : null}
      {form.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {ACCESS_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{ACCESS_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={form.reloadLatest}>
              {ACCESS_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {form.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{ACCESS_CONTENT.overrideErrorTitle}</p>
          <p>{form.errorMessage}</p>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="access-override-capability"
            className="text-label font-medium text-foreground"
          >
            {ACCESS_CONTENT.overrideCapabilityLabel}
          </label>
          <select
            id="access-override-capability"
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
            value={form.capability}
            disabled={disabled}
            onChange={(event) => form.setCapability(event.target.value as CapabilityName)}
          >
            {CAPABILITIES.map((capability) => (
              <option key={capability} value={capability}>
                {`${CAPABILITY_LABELS[capability]} (${capability})`}
              </option>
            ))}
          </select>
          <p className="text-meta text-muted">{CAPABILITY_DESCRIPTIONS[form.capability]}</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="access-override-scope" className="text-label font-medium text-foreground">
            {ACCESS_CONTENT.overrideScopeLabel}
          </label>
          <select
            id="access-override-scope"
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
            value={form.scope}
            disabled={disabled}
            onChange={(event) => form.setScope(event.target.value as CapabilityScopeName)}
          >
            {form.allowedScopes.map((scope) => (
              <option key={scope} value={scope}>
                {CAPABILITY_SCOPE_LABELS[scope]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {form.scope === "group" ? (
        <div className="flex flex-col gap-1.5">
          {form.eligibleGroups.length === 0 ? (
            <p className="text-meta text-muted">{ACCESS_CONTENT.overrideNoGroupNote}</p>
          ) : (
            <>
              <label
                htmlFor="access-override-group"
                className="text-label font-medium text-foreground"
              >
                {ACCESS_CONTENT.overrideGroupLabel}
              </label>
              <select
                id="access-override-group"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                value={form.groupId}
                disabled={disabled}
                onChange={(event) => form.setGroupId(event.target.value)}
              >
                {form.eligibleGroups.map((group) => (
                  <option key={group.groupId} value={group.groupId}>
                    {group.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="access-override-effect" className="text-label font-medium text-foreground">
          {ACCESS_CONTENT.overrideEffectLabel}
        </label>
        <select
          id="access-override-effect"
          className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
          value={form.effect}
          disabled={disabled}
          onChange={(event) => form.setEffect(event.target.value as OverrideEffectName)}
        >
          <option value="allow">{OVERRIDE_EFFECT_LABELS.allow}</option>
          <option value="deny">{OVERRIDE_EFFECT_LABELS.deny}</option>
        </select>
        <p className="text-meta text-muted">{ACCESS_CONTENT.overrideEffectNote}</p>
      </div>
      <TextAreaField
        id="access-override-reason"
        label={ACCESS_CONTENT.overrideReasonLabel}
        placeholder={ACCESS_CONTENT.overrideReasonPlaceholder}
        hint={ACCESS_CONTENT.overrideReasonHint}
        maxLength={300}
        value={form.reason}
        disabled={disabled}
        onChange={(event) => form.setReason(event.target.value)}
      />
      {form.fieldError ? (
        <p role="alert" className="text-meta font-medium text-danger">
          {form.fieldError}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={disabled || groupRequired}>
          {form.pending
            ? ACCESS_CONTENT.overrideSubmittingLabel
            : ACCESS_CONTENT.overrideSubmitLabel}
        </Button>
      </div>
    </form>
  );
}
