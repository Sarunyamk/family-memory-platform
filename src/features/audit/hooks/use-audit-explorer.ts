"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { AUDIT_AUTO_REFRESH_INTERVAL_MS, AUDIT_PAGE_SIZE } from "../constants/audit-content";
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
type AuditTouchedFields = { familyId: boolean; from: boolean; to: boolean };
const EMPTY_TOUCHED_FIELDS: AuditTouchedFields = { familyId: false, from: false, to: false };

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
  const [touchedFields, setTouchedFields] = useState<AuditTouchedFields>(EMPTY_TOUCHED_FIELDS);
  const [phase, setPhase] = useState<AuditLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const requestSequence = useRef(0);
  const latestFiltersRef = useRef<AuditFilterValues>(initialFilters);
  const refreshRef = useRef<() => void>(() => {});
  const validationResult = validateAuditFilterInputs(
    { action: actionInput, familyId: familyIdInput, from: fromInput, to: toInput },
    timeZone,
  );
  const filterErrors: AuditFilterErrors = {
    familyId: validationActive || touchedFields.familyId ? validationResult.errors.familyId : null,
    from: validationActive || touchedFields.from ? validationResult.errors.from : null,
    to:
      validationActive || touchedFields.from || touchedFields.to
        ? validationResult.errors.to
        : null,
  };

  function markFieldTouched(field: keyof AuditTouchedFields): void {
    setTouchedFields((current) => (current[field] ? current : { ...current, [field]: true }));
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
    setTouchedFields(EMPTY_TOUCHED_FIELDS);
    void loadFirstPage(result.filters);
    return null;
  }

  function clearFilter(): void {
    setActionInput("");
    setFamilyIdInput("");
    setFromInput("");
    setToInput("");
    setValidationActive(false);
    setTouchedFields(EMPTY_TOUCHED_FIELDS);
    void loadFirstPage(EMPTY_FILTERS);
  }

  function retry(): void {
    void loadFirstPage(latestFiltersRef.current);
  }

  function refresh(): void {
    if (phase === "loading" || phase === "error") return;
    void loadFirstPage(appliedFilters);
  }

  useEffect(() => {
    refreshRef.current = refresh;
  });

  useEffect(() => {
    if (!autoRefresh) return;
    let timerId = 0;
    const scheduleNext = (): void => {
      timerId = window.setTimeout(() => {
        if (document.visibilityState === "visible") refreshRef.current();
        scheduleNext();
      }, AUDIT_AUTO_REFRESH_INTERVAL_MS);
    };
    const handleVisibilityChange = (): void => {
      if (document.visibilityState !== "visible") return;
      window.clearTimeout(timerId);
      scheduleNext();
      refreshRef.current();
    };
    scheduleNext();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [autoRefresh]);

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
    autoRefresh,
    setAutoRefresh,
    setActionInput,
    setFamilyIdInput,
    setFromInput,
    setToInput,
    markFieldTouched,
    applyFilter,
    clearFilter,
    retry,
    refresh,
    loadMore,
  };
}
