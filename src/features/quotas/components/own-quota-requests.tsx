"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { QuotaRequestPageInfo, QuotaRequestView } from "../types";
import { OwnQuotaRequestCard } from "./own-quota-request-card";

export function OwnQuotaRequests({
  requests,
  pageInfo,
  loadingMore,
  loadMoreError,
  onCancel,
  onLoadMore,
}: {
  requests: readonly QuotaRequestView[];
  pageInfo: QuotaRequestPageInfo;
  loadingMore: boolean;
  loadMoreError: string | null;
  onCancel: (requestId: string, expectedRevision: number) => Promise<ApiEnvelope<QuotaRequestView>>;
  onLoadMore: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{QUOTA_CONTENT.ownRequestsTitle}</CardTitle>
        <CardDescription>{QUOTA_CONTENT.ownRequestsDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {requests.length === 0 ? (
          <EmptyState
            title={QUOTA_CONTENT.requestsEmptyTitle}
            description={QUOTA_CONTENT.requestsEmptyDescription}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li key={request.requestId}>
                <OwnQuotaRequestCard request={request} onCancel={onCancel} />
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
  );
}
