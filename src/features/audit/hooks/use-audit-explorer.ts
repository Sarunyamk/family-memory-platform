"use client";

import { useRef, useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { AUDIT_PAGE_SIZE } from "../constants/audit-content";
import type { AuditEventView, AuditPageInfo, AuditQueryParams, FamilyAuditData } from "../types";
import { toAuditDateTimeIso } from "../utils/to-audit-date-time-iso";

type AuditLoadPhase = "idle" | "loading" | "error";

type AuditAppliedFilters = {
  action: string;
  familyId: string;
  from: string;
  to: string;
};

const EMPTY_FILTERS: AuditAppliedFilters = { action: "", familyId: "", from: "", to: "" };

export type AuditPageRequester = (query: AuditQueryParams) => Promise<ApiEnvelope<FamilyAuditData>>;

export function useAuditExplorer(params: {
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
  requestEvents: AuditPageRequester;
}) {
  const { initialEvents, initialPageInfo, requestEvents } = params;
  const [events, setEvents] = useState<readonly AuditEventView[]>(initialEvents);
  const [pageInfo, setPageInfo] = useState<AuditPageInfo>(initialPageInfo);
  const [actionInput, setActionInput] = useState("");
  const [familyIdInput, setFamilyIdInput] = useState("");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<AuditAppliedFilters>(EMPTY_FILTERS);
  const [phase, setPhase] = useState<AuditLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const latestFiltersRef = useRef<AuditAppliedFilters>(EMPTY_FILTERS);

  async function loadFirstPage(filters: AuditAppliedFilters): Promise<void> {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    latestFiltersRef.current = filters;
    setPhase("loading");
    setErrorMessage(null);
    setLoadingMore(false);
    setLoadMoreError(null);
    const envelope = await requestEvents({
      action: filters.action.length > 0 ? filters.action : undefined,
      familyId: filters.familyId.length > 0 ? filters.familyId : undefined,
      from: filters.from.length > 0 ? filters.from : undefined,
      to: filters.to.length > 0 ? filters.to : undefined,
      limit: AUDIT_PAGE_SIZE,
    });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setPhase("error");
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setEvents(envelope.data.events);
    setPageInfo(envelope.data.pageInfo);
    setAppliedFilters(filters);
    setPhase("idle");
  }

  function applyFilter(): void {
    void loadFirstPage({
      action: actionInput.trim(),
      familyId: familyIdInput.trim(),
      from: toAuditDateTimeIso(fromInput),
      to: toAuditDateTimeIso(toInput),
    });
  }

  function clearFilter(): void {
    setActionInput("");
    setFamilyIdInput("");
    setFromInput("");
    setToInput("");
    void loadFirstPage(EMPTY_FILTERS);
  }

  function retry(): void {
    void loadFirstPage(latestFiltersRef.current);
  }

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || phase === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestEvents({
      action: appliedFilters.action.length > 0 ? appliedFilters.action : undefined,
      familyId: appliedFilters.familyId.length > 0 ? appliedFilters.familyId : undefined,
      from: appliedFilters.from.length > 0 ? appliedFilters.from : undefined,
      to: appliedFilters.to.length > 0 ? appliedFilters.to : undefined,
      cursor: pageInfo.nextCursor,
      limit: AUDIT_PAGE_SIZE,
    });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      setLoadingMore(false);
      return;
    }
    setEvents((current) => {
      const seen = new Set(current.map((event) => event.auditEventId));
      return [...current, ...envelope.data.events.filter((event) => !seen.has(event.auditEventId))];
    });
    setPageInfo(envelope.data.pageInfo);
    setLoadingMore(false);
  }

  return {
    events,
    pageInfo,
    actionInput,
    appliedAction: appliedFilters.action,
    familyIdInput,
    appliedFamilyId: appliedFilters.familyId,
    fromInput,
    appliedFrom: appliedFilters.from,
    toInput,
    appliedTo: appliedFilters.to,
    phase,
    errorMessage,
    loadingMore,
    loadMoreError,
    setActionInput,
    setFamilyIdInput,
    setFromInput,
    setToInput,
    applyFilter,
    clearFilter,
    retry,
    loadMore,
  };
}
