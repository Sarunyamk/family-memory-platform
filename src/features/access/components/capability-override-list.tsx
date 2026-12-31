"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ACCESS_CONTENT } from "../constants/access-content";
import type {
  AccessGroupOption,
  AccessMember,
  CapabilityOverridePageInfo,
  CapabilityOverrideView,
  DeleteCapabilityOverrideResult,
} from "../types";
import { CapabilityOverrideCard } from "./capability-override-card";

export function CapabilityOverrideList({
  overrides,
  members,
  groups,
  pageInfo,
  loadingMore,
  loadMoreError,
  authorizationRevision,
  onDelete,
  onLoadMore,
}: {
  overrides: readonly CapabilityOverrideView[];
  members: readonly AccessMember[];
  groups: readonly AccessGroupOption[];
  pageInfo: CapabilityOverridePageInfo;
  loadingMore: boolean;
  loadMoreError: string | null;
  authorizationRevision: number;
  onDelete: (
    overrideId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DeleteCapabilityOverrideResult>>;
  onLoadMore: () => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const usernameById = new Map(
    members.map((member) => [member.userId, member.username ?? member.userId]),
  );
  const groupNameById = new Map(groups.map((group) => [group.groupId, group.name]));
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ACCESS_CONTENT.overrideListTitle}</CardTitle>
        <CardDescription>{ACCESS_CONTENT.overrideListDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {notice ? (
          <p
            role="status"
            className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
          >
            {notice}
          </p>
        ) : null}
        {overrides.length === 0 ? (
          <EmptyState
            title={ACCESS_CONTENT.overrideListEmptyTitle}
            description={ACCESS_CONTENT.overrideListEmptyDescription}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {overrides.map((override) => (
              <li key={override.overrideId}>
                <CapabilityOverrideCard
                  override={override}
                  targetUsername={usernameById.get(override.userId) ?? override.userId}
                  groupName={
                    override.groupId ? (groupNameById.get(override.groupId) ?? null) : null
                  }
                  updatedByUsername={
                    usernameById.get(override.updatedByUserId) ?? override.updatedByUserId
                  }
                  authorizationRevision={authorizationRevision}
                  onDelete={onDelete}
                  onDeleted={() => setNotice(ACCESS_CONTENT.overrideDeleteSuccessMessage)}
                />
              </li>
            ))}
          </ul>
        )}
        {loadMoreError ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2 text-meta font-medium text-danger"
          >
            <span>{`${ACCESS_CONTENT.loadMoreErrorPrefix}${loadMoreError}`}</span>
            <Button type="button" variant="secondary" disabled={loadingMore} onClick={onLoadMore}>
              {ACCESS_CONTENT.retryLoadMoreLabel}
            </Button>
          </div>
        ) : null}
        {pageInfo.hasMore ? (
          <div className="flex justify-center">
            <Button type="button" variant="secondary" disabled={loadingMore} onClick={onLoadMore}>
              {loadingMore ? ACCESS_CONTENT.loadingMoreLabel : ACCESS_CONTENT.loadMoreLabel}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
