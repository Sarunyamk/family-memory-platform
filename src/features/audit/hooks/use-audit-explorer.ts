"use client";

import { useRef, useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { AUDIT_PAGE_SIZE } from "../constants/audit-content";
import type {
  AuditEventView,
  AuditFilterValues,
  AuditPageInfo,
  AuditQueryParams,
  FamilyAuditData,
} from "../types";
import {
  validateAuditFilterInputs,
  type AuditFilterErrors,
} from "../utils/validate-audit-filter-inputs";

type AuditLoadPhase = "idle" | "loading" | "error";

const EMPTY_FILTERS: AuditFilterValues = { action: "", familyId: "", from: "", to: "" };
const EMPTY_FILTER_ERRORS: AuditFilterErrors = { familyId: null, from: null, to: null };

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
  const [familyIdInput, setFamilyIdInputState] = useState("");
  const [fromInput, setFromInputState] = useState("");
  const [toInput, setToInputState] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<AuditFilterValues>(EMPTY_FILTERS);
  const [filterErrors, setFilterErrors] = useState<AuditFilterErrors>(EMPTY_FILTER_ERRORS);
  const [phase, setPhase] = useState<AuditLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const latestFiltersRef = useRef<AuditFilterValues>(EMPTY_FILTERS);

  function setFamilyIdInput(value: string): void {
    setFamilyIdInputState(value);
    setFilterErrors((current) =>
      current.familyId === null ? current : { ...current, familyId: null },
    );
  }

  function setFromInput(value: string): void {
    setFromInputState(value);
    setFilterErrors((current) =>
      current.from === null && current.to === null ? current : { ...current, from: null, to: null },
    );
  }

  function setToInput(value: string): void {
    setToInputState(value);
    setFilterErrors((current) =>
      current.from === null && current.to === null ? current : { ...current, from: null, to: null },
    );
  }

  async function loadFirstPage(filters: AuditFilterValues): Promise<void> {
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
    const result = validateAuditFilterInputs({
      action: actionInput,
      familyId: familyIdInput,
      from: fromInput,
      to: toInput,
    });
    if (!result.valid) {
      setFilterErrors(result.errors);
      return;
    }
    setFilterErrors(EMPTY_FILTER_ERRORS);
    void loadFirstPage(result.filters);
  }

  function clearFilter(): void {
    setActionInput("");
    setFamilyIdInputState("");
    setFromInputState("");
    setToInputState("");
    setFilterErrors(EMPTY_FILTER_ERRORS);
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
    familyIdError: filterErrors.familyId,
    fromInput,
    appliedFrom: appliedFilters.from,
    fromError: filterErrors.from,
    toInput,
    appliedTo: appliedFilters.to,
    toError: filterErrors.to,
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
