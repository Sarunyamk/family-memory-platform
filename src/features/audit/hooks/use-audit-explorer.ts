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
import { buildAuditFilterUrl } from "../utils/build-audit-filter-url";
import { toAuditDateTimeInputValue } from "../utils/to-audit-date-time-input-value";
import {
  validateAuditFilterInputs,
  type AuditFilterErrors,
} from "../utils/validate-audit-filter-inputs";

type AuditLoadPhase = "idle" | "loading" | "error";
export type AuditFilterField = "familyId" | "from" | "to";

const EMPTY_FILTERS: AuditFilterValues = { action: "", familyId: "", from: "", to: "" };
const EMPTY_FILTER_ERRORS: AuditFilterErrors = { familyId: null, from: null, to: null };

function syncAuditFilterUrl(filters: AuditFilterValues): void {
  if (typeof window === "undefined") return;
  const nextUrl = `${buildAuditFilterUrl(window.location.pathname, filters)}${window.location.hash}`;
  window.history.replaceState(window.history.state, "", nextUrl);
}

export type AuditPageRequester = (query: AuditQueryParams) => Promise<ApiEnvelope<FamilyAuditData>>;

export function useAuditExplorer(params: {
  timeZone: string;
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
  initialFilters?: AuditFilterValues;
  requestEvents: AuditPageRequester;
}) {
  const { timeZone, initialEvents, initialPageInfo, requestEvents } = params;
  const initialFilters = params.initialFilters ?? EMPTY_FILTERS;
  const initialAction = initialFilters.action;
  const initialFamilyId = initialFilters.familyId;
  const initialFrom = initialFilters.from;
  const initialTo = initialFilters.to;
  const [events, setEvents] = useState<readonly AuditEventView[]>(initialEvents);
  const [pageInfo, setPageInfo] = useState<AuditPageInfo>(initialPageInfo);
  const [actionInput, setActionInput] = useState(initialAction);
  const [familyIdInput, setFamilyIdInput] = useState(initialFamilyId);
  const [fromInput, setFromInput] = useState(() =>
    toAuditDateTimeInputValue(initialFrom, timeZone),
  );
  const [toInput, setToInput] = useState(() => toAuditDateTimeInputValue(initialTo, timeZone));
  const [appliedFilters, setAppliedFilters] = useState<AuditFilterValues>(initialFilters);
  const [validationActive, setValidationActive] = useState(false);
  const [phase, setPhase] = useState<AuditLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const latestFiltersRef = useRef<AuditFilterValues>(initialFilters);
  const validationResult = validationActive
    ? validateAuditFilterInputs(
        { action: actionInput, familyId: familyIdInput, from: fromInput, to: toInput },
        timeZone,
      )
    : null;
  const filterErrors: AuditFilterErrors = validationResult?.errors ?? EMPTY_FILTER_ERRORS;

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
    syncAuditFilterUrl(filters);
  }

  function applyFilter(): AuditFilterField | null {
    const result = validateAuditFilterInputs(
      {
        action: actionInput,
        familyId: familyIdInput,
        from: fromInput,
        to: toInput,
      },
      timeZone,
    );
    if (!result.valid) {
      setValidationActive(true);
      if (result.errors.familyId) return "familyId";
      if (result.errors.from) return "from";
      if (result.errors.to) return "to";
      return null;
    }
    setValidationActive(false);
    void loadFirstPage(result.filters);
    return null;
  }

  function clearFilter(): void {
    setActionInput("");
    setFamilyIdInput("");
    setFromInput("");
    setToInput("");
    setValidationActive(false);
    void loadFirstPage(EMPTY_FILTERS);
  }

  function retry(): void {
    void loadFirstPage(latestFiltersRef.current);
  }

  function refresh(): void {
    if (phase === "loading") return;
    void loadFirstPage(appliedFilters);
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
    refresh,
    loadMore,
  };
}
