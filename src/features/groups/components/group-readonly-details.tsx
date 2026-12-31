"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GROUP_ROLE_LABELS_TH } from "@/domain/constants/family-roles";
import { GROUP_MEMBERS_CONTENT } from "../constants/group-members-content";
import { GROUP_TREE_ROOT_CONTENT } from "../constants/group-tree-root-content";
import type { GroupMemberView, GroupTreeRootMemberOption } from "../types";

export function GroupReadOnlyDetails({
  members,
  ownerUserId,
  memberOptions,
  rootMemberIds,
}: {
  members: readonly GroupMemberView[];
  ownerUserId: string | null;
  memberOptions: readonly GroupTreeRootMemberOption[];
  rootMemberIds: readonly string[];
}) {
  const owner = members.find((member) => member.userId === ownerUserId) ?? null;
  const optionById = new Map(memberOptions.map((option) => [option.memberId, option]));
  const rootLabels = rootMemberIds.map(
    (memberId) => optionById.get(memberId)?.nickname ?? memberId,
  );
  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-meta text-muted">
        {GROUP_MEMBERS_CONTENT.readOnlyMemberNote}
      </p>
      <Card>
        <CardHeader>
          <CardTitle as="h2">{GROUP_MEMBERS_CONTENT.membersHeading}</CardTitle>
          <CardDescription>
            {`${GROUP_MEMBERS_CONTENT.ownerCurrentLabel}: ${
              owner?.username ?? GROUP_MEMBERS_CONTENT.ownerUnsetLabel
            }`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="text-meta text-muted">{GROUP_MEMBERS_CONTENT.emptyMembersTitle}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {members.map((member) => (
                <li
                  key={member.userId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/40 px-3 py-2"
                >
                  <span className="break-all font-semibold text-foreground">{member.username}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {member.roles.map((role) => (
                      <Badge key={role} tone={role === "group_owner" ? "primary" : "neutral"}>
                        {GROUP_ROLE_LABELS_TH[role]}
                      </Badge>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle as="h2">{GROUP_TREE_ROOT_CONTENT.title}</CardTitle>
          <CardDescription>{GROUP_TREE_ROOT_CONTENT.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 text-meta text-ink-2">
          <span className="font-medium text-muted">{`${GROUP_TREE_ROOT_CONTENT.currentLabel}:`}</span>
          {rootLabels.length > 0 ? (
            rootLabels.map((label) => (
              <Badge key={label} tone="primary">
                {label}
              </Badge>
            ))
          ) : (
            <span>{GROUP_TREE_ROOT_CONTENT.unsetLabel}</span>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
