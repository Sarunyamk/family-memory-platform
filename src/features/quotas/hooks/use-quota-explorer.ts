"use client";

import { useRef, useState } from "react";
import type { QuotaFeature } from "@/domain/constants/quotas";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { QUOTA_REQUEST_PAGE_SIZE } from "../constants/quotas-content";
import type {
  ApproveQuotaRequestResult,
  DirectAdjustQuotaResult,
  FamilyQuotasView,
  QuotaRequestCreateInput,
  QuotaRequestListData,
  QuotaRequestPageInfo,
  QuotaRequestView,
} from "../types";
import { applyQuotaRecord } from "../utils/apply-quota-record";
import { requestAdjustQuota } from "../utils/request-adjust-quota";
import { requestApproveQuotaRequest } from "../utils/request-approve-quota-request";
import { requestCancelQuotaRequest } from "../utils/request-cancel-quota-request";
import { requestCreateQuotaRequest } from "../utils/request-create-quota-request";
import { requestFamilyQuotas } from "../utils/request-family-quotas";
import { requestListQuotaRequests } from "../utils/request-list-quota-requests";
import { requestRejectQuotaRequest } from "../utils/request-reject-quota-request";

function upsertRequest(
  requests: readonly QuotaRequestView[],
  updated: QuotaRequestView,
): QuotaRequestView[] {
  const exists = requests.some((request) => request.requestId === updated.requestId);
  if (!exists) return [updated, ...requests];
  return requests.map((request) => (request.requestId === updated.requestId ? updated : request));
}

function appendRequests(
  requests: readonly QuotaRequestView[],
  incoming: readonly QuotaRequestView[],
): QuotaRequestView[] {
  const seen = new Set(requests.map((request) => request.requestId));
  return [...requests, ...incoming.filter((request) => !seen.has(request.requestId))];
}

export function useQuotaExplorer(params: {
  familyId: string;
  actorId: string;
  canManage: boolean;
  initialOwnQuotas: FamilyQuotasView | null;
  initialOwnRequests: QuotaRequestListData;
  initialManagerRequests: QuotaRequestListData;
}) {
  const {
    familyId,
    actorId,
    canManage,
    initialOwnQuotas,
    initialOwnRequests,
    initialManagerRequests,
  } = params;
  const [ownQuotas, setOwnQuotas] = useState<FamilyQuotasView | null>(initialOwnQuotas);
  const [ownRequests, setOwnRequests] = useState<readonly QuotaRequestView[]>(
    initialOwnRequests.requests,
  );
  const [ownPageInfo, setOwnPageInfo] = useState<QuotaRequestPageInfo>(initialOwnRequests.pageInfo);
  const [ownLoadingMore, setOwnLoadingMore] = useState(false);
  const [ownLoadMoreError, setOwnLoadMoreError] = useState<string | null>(null);
  const [managerRequests, setManagerRequests] = useState<readonly QuotaRequestView[]>(
    initialManagerRequests.requests,
  );
  const [managerPageInfo, setManagerPageInfo] = useState<QuotaRequestPageInfo>(
    initialManagerRequests.pageInfo,
  );
  const [managerLoadingMore, setManagerLoadingMore] = useState(false);
  const [managerLoadMoreError, setManagerLoadMoreError] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState(initialOwnQuotas?.userId ?? "");
  const [selectedQuotas, setSelectedQuotas] = useState<FamilyQuotasView | null>(initialOwnQuotas);
  const [selectedLoading, setSelectedLoading] = useState(false);
  const [selectedLoadError, setSelectedLoadError] = useState<string | null>(null);
  const selectedRequestSequence = useRef(0);

  function syncRequest(updated: QuotaRequestView): void {
    if (updated.userId === actorId) {
      setOwnRequests((current) => upsertRequest(current, updated));
    }
    if (canManage) {
      setManagerRequests((current) => upsertRequest(current, updated));
    }
  }

  async function createRequest(
    input: QuotaRequestCreateInput,
  ): Promise<ApiEnvelope<QuotaRequestView>> {
    const envelope = await requestCreateQuotaRequest({
      familyId,
      input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setOwnRequests((current) => upsertRequest(current, envelope.data));
      if (canManage) {
        setManagerRequests((current) => upsertRequest(current, envelope.data));
      }
    }
    return envelope;
  }

  async function cancelRequest(
    requestId: string,
    expectedRequestRevision: number,
  ): Promise<ApiEnvelope<QuotaRequestView>> {
    const envelope = await requestCancelQuotaRequest({
      familyId,
      requestId,
      expectedRequestRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) syncRequest(envelope.data);
    return envelope;
  }

  async function approveRequest(
    request: QuotaRequestView,
    grantedCeiling: number,
  ): Promise<ApiEnvelope<ApproveQuotaRequestResult>> {
    const envelope = await requestApproveQuotaRequest({
      familyId,
      requestId: request.requestId,
      grantedCeiling,
      expectedRequestRevision: request.revision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      syncRequest(envelope.data.request);
      if (request.userId === actorId) {
        setOwnQuotas((current) =>
          current ? applyQuotaRecord(current, envelope.data.quota) : current,
        );
      }
      if (canManage) {
        setSelectedQuotas((current) =>
          current && current.userId === request.userId
            ? applyQuotaRecord(current, envelope.data.quota)
            : current,
        );
      }
    }
    return envelope;
  }

  async function rejectRequest(
    request: QuotaRequestView,
    reason?: string,
  ): Promise<ApiEnvelope<QuotaRequestView>> {
    const envelope = await requestRejectQuotaRequest({
      familyId,
      requestId: request.requestId,
      expectedRequestRevision: request.revision,
      reason,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) syncRequest(envelope.data);
    return envelope;
  }

  async function adjustQuota(
    userId: string,
    feature: QuotaFeature,
    ceiling: number,
    expectedRevision: number,
  ): Promise<ApiEnvelope<DirectAdjustQuotaResult>> {
    const envelope = await requestAdjustQuota({
      familyId,
      userId,
      feature,
      ceiling,
      expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setSelectedQuotas((current) =>
        current && current.userId === userId
          ? applyQuotaRecord(current, envelope.data.quota)
          : current,
      );
      if (userId === actorId) {
        setOwnQuotas((current) =>
          current ? applyQuotaRecord(current, envelope.data.quota) : current,
        );
      }
      if (envelope.data.closedRequest) syncRequest(envelope.data.closedRequest);
    }
    return envelope;
  }

  async function selectMember(memberId: string): Promise<void> {
    if (!canManage || memberId.length === 0) return;
    const sequence = selectedRequestSequence.current + 1;
    selectedRequestSequence.current = sequence;
    setSelectedMemberId(memberId);
    setSelectedLoading(true);
    setSelectedLoadError(null);
    const envelope = await requestFamilyQuotas({ familyId, userId: memberId });
    if (selectedRequestSequence.current !== sequence) return;
    setSelectedLoading(false);
    if (!envelope.ok) {
      setSelectedQuotas(null);
      setSelectedLoadError(formatApiErrorNotice(envelope.error));
      return;
    }
    setSelectedQuotas(envelope.data);
  }

  async function loadMoreOwnRequests(): Promise<void> {
    if (!ownPageInfo.nextCursor || ownLoadingMore) return;
    setOwnLoadingMore(true);
    setOwnLoadMoreError(null);
    const envelope = await requestListQuotaRequests({
      familyId,
      query: {
        userId: actorId,
        cursor: ownPageInfo.nextCursor,
        limit: QUOTA_REQUEST_PAGE_SIZE,
      },
    });
    if (!envelope.ok) {
      setOwnLoadMoreError(formatApiErrorNotice(envelope.error));
      setOwnLoadingMore(false);
      return;
    }
    setOwnRequests((current) => appendRequests(current, envelope.data.requests));
    setOwnPageInfo(envelope.data.pageInfo);
    setOwnLoadingMore(false);
  }

  async function loadMoreManagerRequests(): Promise<void> {
    if (!canManage || !managerPageInfo.nextCursor || managerLoadingMore) return;
    setManagerLoadingMore(true);
    setManagerLoadMoreError(null);
    const envelope = await requestListQuotaRequests({
      familyId,
      query: { cursor: managerPageInfo.nextCursor, limit: QUOTA_REQUEST_PAGE_SIZE },
    });
    if (!envelope.ok) {
      setManagerLoadMoreError(formatApiErrorNotice(envelope.error));
      setManagerLoadingMore(false);
      return;
    }
    setManagerRequests((current) => appendRequests(current, envelope.data.requests));
    setManagerPageInfo(envelope.data.pageInfo);
    setManagerLoadingMore(false);
  }

  return {
    ownQuotas,
    ownRequests,
    ownPageInfo,
    ownLoadingMore,
    ownLoadMoreError,
    managerRequests,
    managerPageInfo,
    managerLoadingMore,
    managerLoadMoreError,
    selectedMemberId,
    selectedQuotas,
    selectedLoading,
    selectedLoadError,
    createRequest,
    cancelRequest,
    approveRequest,
    rejectRequest,
    adjustQuota,
    selectMember,
    loadMoreOwnRequests,
    loadMoreManagerRequests,
  };
}
