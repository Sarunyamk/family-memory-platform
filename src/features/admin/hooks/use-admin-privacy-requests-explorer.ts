"use client";

import { useState } from "react";
import {
  PRIVACY_REQUEST_LIST_DEFAULT_LIMIT,
  type PrivacyRequestRequesterKind,
  type PrivacyRequestState,
  type PrivacyRequestType,
} from "@/domain/constants/privacy";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type {
  AdminPrivacyRequestFilters,
  AdminPrivacyRequestPageInfo,
  AdminPrivacyRequestView,
} from "../types";
import { requestListAdminPrivacyRequests } from "../utils/request-list-admin-privacy-requests";

const PAGE_LIMIT = PRIVACY_REQUEST_LIST_DEFAULT_LIMIT;

function appendUnique(
  current: readonly AdminPrivacyRequestView[],
  incoming: readonly AdminPrivacyRequestView[],
): AdminPrivacyRequestView[] {
  const seen = new Set(current.map((request) => request.requestId));
  return [...current, ...incoming.filter((request) => !seen.has(request.requestId))];
}

export function useAdminPrivacyRequestsExplorer(params: {
  initialRequests: readonly AdminPrivacyRequestView[];
  initialPageInfo: AdminPrivacyRequestPageInfo;
}) {
  const [requests, setRequests] = useState<readonly AdminPrivacyRequestView[]>(
    params.initialRequests,
  );
  const [pageInfo, setPageInfo] = useState<AdminPrivacyRequestPageInfo>(params.initialPageInfo);
  const [draftState, setDraftState] = useState<"" | PrivacyRequestState>("");
  const [draftType, setDraftType] = useState<"" | PrivacyRequestType>("");
  const [draftRequesterKind, setDraftRequesterKind] = useState<"" | PrivacyRequestRequesterKind>(
    "",
  );
  const [appliedFilters, setAppliedFilters] = useState<AdminPrivacyRequestFilters>({});
  const [filtering, setFiltering] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [loadMorePending, setLoadMorePending] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function buildDraftFilters(): AdminPrivacyRequestFilters {
    return {
      ...(draftState ? { state: draftState } : {}),
      ...(draftType ? { type: draftType } : {}),
      ...(draftRequesterKind ? { requesterKind: draftRequesterKind } : {}),
    };
  }

  async function loadFirstPage(filters: AdminPrivacyRequestFilters): Promise<void> {
    setFiltering(true);
    setFilterError(null);
    setLoadMoreError(null);
    setSuccessMessage(null);
    const envelope = await requestListAdminPrivacyRequests({ filters, limit: PAGE_LIMIT });
    setFiltering(false);
    if (!envelope.ok) {
      setFilterError(formatApiErrorNotice(envelope.error));
      return;
    }
    setRequests(envelope.data.requests);
    setPageInfo(envelope.data.pageInfo);
    setAppliedFilters(filters);
  }

  async function applyFilters(): Promise<void> {
    if (filtering) return;
    await loadFirstPage(buildDraftFilters());
  }

  async function resetFilters(): Promise<void> {
    if (filtering) return;
    setDraftState("");
    setDraftType("");
    setDraftRequesterKind("");
    await loadFirstPage({});
  }

  async function loadMore(): Promise<void> {
    if (loadMorePending || !pageInfo.nextCursor) return;
    setLoadMorePending(true);
    setLoadMoreError(null);
    const envelope = await requestListAdminPrivacyRequests({
      filters: appliedFilters,
      cursor: pageInfo.nextCursor,
      limit: PAGE_LIMIT,
    });
    setLoadMorePending(false);
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      return;
    }
    setRequests((current) => appendUnique(current, envelope.data.requests));
    setPageInfo(envelope.data.pageInfo);
  }

  function replaceRequest(updated: AdminPrivacyRequestView): void {
    setRequests((current) =>
      current.map((request) => (request.requestId === updated.requestId ? updated : request)),
    );
  }

  function announceSuccess(message: string): void {
    setSuccessMessage(message);
  }

  function retryFilters(): void {
    void loadFirstPage(buildDraftFilters());
  }

  return {
    requests,
    pageInfo,
    draftState,
    setDraftState,
    draftType,
    setDraftType,
    draftRequesterKind,
    setDraftRequesterKind,
    filtering,
    filterError,
    loadMorePending,
    loadMoreError,
    successMessage,
    applyFilters,
    resetFilters,
    loadMore,
    replaceRequest,
    announceSuccess,
    retryFilters,
  };
}
