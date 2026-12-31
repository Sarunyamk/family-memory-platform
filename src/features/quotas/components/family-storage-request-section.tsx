"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import { useFamilyStorageRequests } from "../hooks/use-family-storage-requests";
import type { QuotaRequestPageInfo, StorageRequestCreateInput, StorageRequestView } from "../types";
import { FamilyStorageRequestCard } from "./family-storage-request-card";
import { FamilyStorageRequestForm } from "./family-storage-request-form";

export function FamilyStorageRequestSection({
  familyId,
  currentCeilingBytes,
  initialRequests,
  initialPageInfo,
}: {
  familyId: string;
  currentCeilingBytes: number;
  initialRequests: readonly StorageRequestView[];
  initialPageInfo: QuotaRequestPageInfo;
}) {
  const storageRequests = useFamilyStorageRequests({
    familyId,
    initialRequests,
    initialPageInfo,
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const pendingNoticeRef = useRef<HTMLDivElement>(null);
  const focusPendingAfterCreateRef = useRef(false);
  const hasPending = storageRequests.requests.some((request) => request.status === "pending");

  useEffect(() => {
    const target =
      focusPendingAfterCreateRef.current && hasPending ? pendingNoticeRef.current : null;
    focusPendingAfterCreateRef.current = false;
    target?.focus();
  }, [hasPending]);

  async function createRequest(
    input: StorageRequestCreateInput,
  ): Promise<ApiEnvelope<StorageRequestView>> {
    setSuccessMessage(null);
    const envelope = await storageRequests.createRequest(input);
    focusPendingAfterCreateRef.current = envelope.ok;
    setSuccessMessage(envelope.ok ? QUOTA_CONTENT.storageRequestSuccessMessage : null);
    return envelope;
  }

  return (
    <div className="flex flex-col gap-5">
      {successMessage ? (
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {successMessage}
        </p>
      ) : null}
      {hasPending ? (
        <div
          ref={pendingNoticeRef}
          id="storage-request-pending-notice"
          tabIndex={-1}
          className="rounded-lg border border-border bg-background/60 p-4 text-meta text-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {QUOTA_CONTENT.storageRequestPendingMessage}
        </div>
      ) : (
        <FamilyStorageRequestForm
          currentCeilingBytes={currentCeilingBytes}
          onCreate={createRequest}
        />
      )}
      <Card>
        <CardHeader>
          <CardTitle as="h2">{QUOTA_CONTENT.storageRequestsTitle}</CardTitle>
          <CardDescription>{QUOTA_CONTENT.storageRequestsDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {storageRequests.requests.length === 0 ? (
            <EmptyState
              title={QUOTA_CONTENT.storageRequestsEmptyTitle}
              description={QUOTA_CONTENT.storageRequestsEmptyDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {storageRequests.requests.map((request) => (
                <li key={request.requestId}>
                  <FamilyStorageRequestCard
                    request={request}
                    onCancel={storageRequests.cancelRequest}
                  />
                </li>
              ))}
            </ul>
          )}
          {storageRequests.loadMoreError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2 text-meta font-medium text-danger"
            >
              <span>{`${QUOTA_CONTENT.loadMoreErrorPrefix}${storageRequests.loadMoreError}`}</span>
              <Button
                type="button"
                variant="secondary"
                disabled={storageRequests.loadingMore}
                onClick={() => {
                  void storageRequests.loadMore();
                }}
              >
                {QUOTA_CONTENT.retryLoadMoreLabel}
              </Button>
            </div>
          ) : null}
          {storageRequests.pageInfo.hasMore ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                disabled={storageRequests.loadingMore}
                onClick={() => {
                  void storageRequests.loadMore();
                }}
              >
                {storageRequests.loadingMore
                  ? QUOTA_CONTENT.loadingMoreLabel
                  : QUOTA_CONTENT.loadMoreLabel}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
