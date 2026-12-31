"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { GROUPS_CONTENT } from "../constants/groups-content";
import type { GroupSummaryView, GroupUpdatedData } from "../types";
import { GroupEditForm } from "./group-edit-form";

export function GroupItem({
  familyId,
  group,
  onUpdated,
}: {
  familyId: string;
  group: GroupSummaryView;
  onUpdated: (group: GroupUpdatedData) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const ownerLabel = group.owner
    ? (group.owner.username ?? group.owner.userId)
    : GROUPS_CONTENT.ownerUnset;

  function handleUpdated(updated: GroupUpdatedData): void {
    onUpdated(updated);
    setEditing(false);
    setNotice(GROUPS_CONTENT.updateSuccessMessage);
  }

  return (
    <article className="flex h-full flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="break-words font-serif text-h3 font-semibold text-foreground">
          {group.name}
        </h3>
        <Badge tone="neutral">{`${group.memberCount} ${GROUPS_CONTENT.memberCountSuffix}`}</Badge>
      </div>
      {group.description ? (
        <p className="whitespace-pre-wrap break-words text-body text-ink-2">{group.description}</p>
      ) : (
        <p className="text-meta text-muted">{GROUPS_CONTENT.noDescription}</p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-meta">
        <dt className="font-medium text-muted">{GROUPS_CONTENT.ownerLabel}</dt>
        <dd className="break-all text-ink-2">{ownerLabel}</dd>
      </dl>
      {notice ? (
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
        >
          {notice}
        </p>
      ) : null}
      {editing ? (
        <GroupEditForm
          familyId={familyId}
          group={group}
          onUpdated={handleUpdated}
          onCancel={() => setEditing(false)}
        />
      ) : null}
      {group.canManage && !editing ? (
        <div className="mt-auto flex flex-wrap gap-2">
          <ButtonLink href={`/families/${familyId}/groups/${group.groupId}`} variant="primary">
            {GROUPS_CONTENT.manageMembersLabel}
          </ButtonLink>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setNotice(null);
              setEditing(true);
            }}
          >
            {GROUPS_CONTENT.editTriggerLabel}
          </Button>
        </div>
      ) : null}
    </article>
  );
}
