"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { GROUP_TREE_ROOT_CONTENT } from "../constants/group-tree-root-content";
import { useGroupTreeRootForm } from "../hooks/use-group-tree-root-form";
import type { GroupTreeRootMemberOption } from "../types";

function memberLabel(option: GroupTreeRootMemberOption): string {
  return option.alias ? `${option.nickname} (${option.alias})` : option.nickname;
}

export function GroupTreeRootSection({
  familyId,
  groupId,
  initialTreeRevision,
  initialRootMemberIds,
  memberOptions,
  canManage,
}: {
  familyId: string;
  groupId: string;
  initialTreeRevision: number;
  initialRootMemberIds: readonly string[];
  memberOptions: readonly GroupTreeRootMemberOption[];
  canManage: boolean;
}) {
  const form = useGroupTreeRootForm({
    familyId,
    groupId,
    initialTreeRevision,
    initialRootMemberIds,
    canManage,
  });
  const optionById = new Map(memberOptions.map((option) => [option.memberId, option]));
  const savedRootLabels = form.savedRootMemberIds.map(
    (memberId) => optionById.get(memberId)?.nickname ?? memberId,
  );
  const disabled = form.saving || form.conflict;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{GROUP_TREE_ROOT_CONTENT.title}</CardTitle>
        <CardDescription>{GROUP_TREE_ROOT_CONTENT.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {form.conflict ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
          >
            <div className="flex flex-col gap-1">
              <p className="font-serif text-label font-semibold text-foreground">
                {GROUP_TREE_ROOT_CONTENT.conflictTitle}
              </p>
              <p className="text-meta text-ink-2">{GROUP_TREE_ROOT_CONTENT.conflictDescription}</p>
            </div>
            <div>
              <Button type="button" variant="secondary" onClick={form.reloadLatest}>
                {GROUP_TREE_ROOT_CONTENT.conflictReloadLabel}
              </Button>
            </div>
          </div>
        ) : null}
        {form.error ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{form.error.title}</p>
            <p>{form.error.message}</p>
          </div>
        ) : null}
        {form.notice ? (
          <p
            role="status"
            className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
          >
            {form.notice}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-meta text-ink-2">
          <span className="font-medium text-muted">{`${GROUP_TREE_ROOT_CONTENT.currentLabel}:`}</span>
          {savedRootLabels.length > 0 ? (
            savedRootLabels.map((label) => (
              <Badge key={label} tone="primary">
                {label}
              </Badge>
            ))
          ) : (
            <span>{GROUP_TREE_ROOT_CONTENT.unsetLabel}</span>
          )}
        </div>
        {!canManage ? (
          <p className="text-meta text-muted">{GROUP_TREE_ROOT_CONTENT.readOnlyNote}</p>
        ) : memberOptions.length === 0 ? (
          <p className="text-meta text-muted">{GROUP_TREE_ROOT_CONTENT.noMembersNote}</p>
        ) : (
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void form.submit();
            }}
          >
            {form.fieldError ? (
              <p role="alert" className="text-meta font-medium text-danger">
                {form.fieldError}
              </p>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 flex-col gap-1.5">
                <label
                  htmlFor="group-tree-root-primary"
                  className="text-label font-medium text-foreground"
                >
                  {GROUP_TREE_ROOT_CONTENT.primaryLabel}
                </label>
                <select
                  id="group-tree-root-primary"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={form.primaryMemberId}
                  disabled={disabled}
                  onChange={(event) => form.setPrimaryMemberId(event.target.value)}
                >
                  <option value="">{GROUP_TREE_ROOT_CONTENT.primaryPlaceholder}</option>
                  {memberOptions.map((option) => (
                    <option key={option.memberId} value={option.memberId}>
                      {memberLabel(option)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <label
                  htmlFor="group-tree-root-secondary"
                  className="text-label font-medium text-foreground"
                >
                  {GROUP_TREE_ROOT_CONTENT.secondaryLabel}
                </label>
                <select
                  id="group-tree-root-secondary"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={form.secondaryMemberId}
                  disabled={disabled}
                  onChange={(event) => form.setSecondaryMemberId(event.target.value)}
                >
                  <option value="">{GROUP_TREE_ROOT_CONTENT.secondaryPlaceholder}</option>
                  {memberOptions.map((option) => (
                    <option key={option.memberId} value={option.memberId}>
                      {memberLabel(option)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-meta text-muted">{GROUP_TREE_ROOT_CONTENT.hint}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={disabled}>
                {form.saving
                  ? GROUP_TREE_ROOT_CONTENT.submittingLabel
                  : GROUP_TREE_ROOT_CONTENT.submitLabel}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
