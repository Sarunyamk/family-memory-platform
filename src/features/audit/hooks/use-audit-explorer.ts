"use client";

import { useRef, useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { AUDIT_PAGE_SIZE } from "../constants/audit-content";
import type { AuditEventView, AuditPageInfo, AuditQueryParams, FamilyAuditData } from "../types";

type AuditLoadPhase = "idle" | "loading" | "error";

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
  const [appliedAction, setAppliedAction] = useState("");
  const [phase, setPhase] = useState<AuditLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const latestActionRef = useRef("");

  async function loadFirstPage(action: string): Promise<void> {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    latestActionRef.current = action;
    setPhase("loading");
    setErrorMessage(null);
    setLoadingMore(false);
    setLoadMoreError(null);
    const envelope = await requestEvents({
      action: action.length > 0 ? action : undefined,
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
    setAppliedAction(action);
    setPhase("idle");
  }

  function applyFilter(): void {
    void loadFirstPage(actionInput.trim());
  }

  function clearFilter(): void {
    setActionInput("");
    void loadFirstPage("");
  }

  function retry(): void {
    void loadFirstPage(latestActionRef.current);
  }

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || phase === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestEvents({
      action: appliedAction.length > 0 ? appliedAction : undefined,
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
    appliedAction,
    phase,
    errorMessage,
    loadingMore,
    loadMoreError,
    setActionInput,
    applyFilter,
    clearFilter,
    retry,
    loadMore,
  };
}
