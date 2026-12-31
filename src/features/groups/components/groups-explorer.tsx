"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { GROUPS_CONTENT } from "../constants/groups-content";
import type { GroupCreatedData, GroupSummaryView, GroupUpdatedData } from "../types";
import { GroupCreateForm } from "./group-create-form";
import { GroupItem } from "./group-item";

export function GroupsExplorer({
  familyId,
  initialGroups,
  canCreate,
}: {
  familyId: string;
  initialGroups: readonly GroupSummaryView[];
  canCreate: boolean;
}) {
  const [groups, setGroups] = useState<readonly GroupSummaryView[]>(initialGroups);

  function handleCreated(created: GroupCreatedData): void {
    setGroups((current) => [
      ...current,
      {
        groupId: created.groupId,
        familyId: created.familyId,
        name: created.name,
        description: created.description,
        owner: created.ownerUserId ? { userId: created.ownerUserId, username: null } : null,
        memberCount: 0,
        groupRevision: created.groupRevision,
        canManage: true,
      },
    ]);
  }

  function handleUpdated(updated: GroupUpdatedData): void {
    setGroups((current) =>
      current.map((group) =>
        group.groupId === updated.groupId
          ? {
              ...group,
              name: updated.name,
              description: updated.description,
              groupRevision: updated.groupRevision,
            }
          : group,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {canCreate ? (
        <GroupCreateForm familyId={familyId} onCreated={handleCreated} />
      ) : (
        <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-meta text-muted">
          {GROUPS_CONTENT.readOnlyNote}
        </p>
      )}
      <section aria-labelledby="groups-list-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="groups-list-heading" className="font-serif text-h2 font-semibold text-foreground">
            {GROUPS_CONTENT.listHeading}
          </h2>
          <p className="text-meta text-muted">{`${groups.length} ${GROUPS_CONTENT.countSuffix}`}</p>
        </div>
        {groups.length === 0 ? (
          <EmptyState
            title={GROUPS_CONTENT.emptyTitle}
            description={
              canCreate
                ? GROUPS_CONTENT.emptyManagerDescription
                : GROUPS_CONTENT.emptyMemberDescription
            }
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {groups.map((group) => (
              <li key={group.groupId}>
                <GroupItem familyId={familyId} group={group} onUpdated={handleUpdated} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
