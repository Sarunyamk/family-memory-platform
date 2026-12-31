"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { QuotaFeature } from "@/domain/constants/quotas";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type {
  ApproveQuotaRequestResult,
  DirectAdjustQuotaResult,
  FamilyQuotasView,
  QuotaMemberOption,
  QuotaRequestPageInfo,
  QuotaRequestView,
} from "../types";
import { QuotaMemberManager } from "./quota-member-manager";
import { QuotaRequestDecisionCard } from "./quota-request-decision-card";

export function QuotaManagerSection({
  members,
  selectedMemberId,
  selectedQuotas,
  selectedLoading,
  selectedLoadError,
  onSelectMember,
  onRetrySelectedMember,
  onAdjustQuota,
  requests,
  pageInfo,
  loadingMore,
  loadMoreError,
  onLoadMore,
  onApprove,
  onReject,
}: {
  members: readonly QuotaMemberOption[];
  selectedMemberId: string;
  selectedQuotas: FamilyQuotasView | null;
  selectedLoading: boolean;
  selectedLoadError: string | null;
  onSelectMember: (memberId: string) => void;
  onRetrySelectedMember: () => void;
  onAdjustQuota: (
    userId: string,
    feature: QuotaFeature,
    ceiling: number,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DirectAdjustQuotaResult>>;
  requests: readonly QuotaRequestView[];
  pageInfo: QuotaRequestPageInfo;
  loadingMore: boolean;
  loadMoreError: string | null;
  onLoadMore: () => void;
  onApprove: (
    request: QuotaRequestView,
    grantedCeiling: number,
  ) => Promise<ApiEnvelope<ApproveQuotaRequestResult>>;
  onReject: (request: QuotaRequestView, reason?: string) => Promise<ApiEnvelope<QuotaRequestView>>;
}) {
  const usernameById = new Map(members.map((member) => [member.userId, member.username]));
  return (
    <section aria-labelledby="quota-manager-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="quota-manager-heading" className="font-serif text-h2 font-semibold text-foreground">
          {QUOTA_CONTENT.managerTitle}
        </h2>
        <p className="text-body text-muted">{QUOTA_CONTENT.managerDescription}</p>
      </div>
      <QuotaMemberManager
        members={members}
        selectedMemberId={selectedMemberId}
        selectedQuotas={selectedQuotas}
        loading={selectedLoading}
        loadError={selectedLoadError}
        onSelectMember={onSelectMember}
        onRetry={onRetrySelectedMember}
        onAdjustQuota={onAdjustQuota}
      />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{QUOTA_CONTENT.managerRequestsTitle}</CardTitle>
          <CardDescription>{QUOTA_CONTENT.managerRequestsDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {requests.length === 0 ? (
            <EmptyState
              title={QUOTA_CONTENT.managerRequestsEmptyTitle}
              description={QUOTA_CONTENT.managerRequestsEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {requests.map((request) => (
                <li key={request.requestId}>
                  <QuotaRequestDecisionCard
                    request={request}
                    requesterUsername={usernameById.get(request.userId) ?? request.userId}
                    onApprove={onApprove}
                    onReject={onReject}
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
              <span>{`${QUOTA_CONTENT.loadMoreErrorPrefix}${loadMoreError}`}</span>
              <Button type="button" variant="secondary" disabled={loadingMore} onClick={onLoadMore}>
                {QUOTA_CONTENT.retryLoadMoreLabel}
              </Button>
            </div>
          ) : null}
          {pageInfo.hasMore ? (
            <div className="flex justify-center">
              <Button type="button" variant="secondary" disabled={loadingMore} onClick={onLoadMore}>
                {loadingMore ? QUOTA_CONTENT.loadingMoreLabel : QUOTA_CONTENT.loadMoreLabel}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
