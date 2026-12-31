"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { STORAGE_REQUEST_PAGE_SIZE } from "../constants/quotas-content";
import type { QuotaRequestPageInfo, StorageRequestCreateInput, StorageRequestView } from "../types";
import { requestCancelStorageRequest } from "../utils/request-cancel-storage-request";
import { requestCreateStorageRequest } from "../utils/request-create-storage-request";
import { requestListStorageRequests } from "../utils/request-list-storage-requests";

function upsertRequest(
  requests: readonly StorageRequestView[],
  updated: StorageRequestView,
): StorageRequestView[] {
  const exists = requests.some((request) => request.requestId === updated.requestId);
  if (!exists) return [updated, ...requests];
  return requests.map((request) => (request.requestId === updated.requestId ? updated : request));
}

function appendRequests(
  requests: readonly StorageRequestView[],
  incoming: readonly StorageRequestView[],
): StorageRequestView[] {
  const seen = new Set(requests.map((request) => request.requestId));
  return [...requests, ...incoming.filter((request) => !seen.has(request.requestId))];
}

export function useFamilyStorageRequests(params: {
  familyId: string;
  initialRequests: readonly StorageRequestView[];
  initialPageInfo: QuotaRequestPageInfo;
}) {
  const { familyId, initialRequests, initialPageInfo } = params;
  const [requests, setRequests] = useState<readonly StorageRequestView[]>(initialRequests);
  const [pageInfo, setPageInfo] = useState<QuotaRequestPageInfo>(initialPageInfo);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  async function createRequest(
    input: StorageRequestCreateInput,
  ): Promise<ApiEnvelope<StorageRequestView>> {
    const envelope = await requestCreateStorageRequest({
      familyId,
      input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRequests((current) => upsertRequest(current, envelope.data));
    }
    return envelope;
  }

  async function cancelRequest(
    requestId: string,
    expectedRevision: number,
  ): Promise<ApiEnvelope<StorageRequestView>> {
    const envelope = await requestCancelStorageRequest({
      familyId,
      requestId,
      expectedRequestRevision: expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRequests((current) => upsertRequest(current, envelope.data));
    }
    return envelope;
  }

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListStorageRequests({
      familyId,
      cursor: pageInfo.nextCursor,
      limit: STORAGE_REQUEST_PAGE_SIZE,
    });
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      setLoadingMore(false);
      return;
    }
    setRequests((current) => appendRequests(current, envelope.data.requests));
    setPageInfo(envelope.data.pageInfo);
    setLoadingMore(false);
  }

  return {
    requests,
    pageInfo,
    loadingMore,
    loadMoreError,
    createRequest,
    cancelRequest,
    loadMore,
  };
}
