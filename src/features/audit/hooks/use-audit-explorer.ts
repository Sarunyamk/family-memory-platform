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
  const [familyIdInput, setFamilyIdInput] = useState("");
  const [appliedFamilyId, setAppliedFamilyId] = useState("");
  const [phase, setPhase] = useState<AuditLoadPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const latestActionRef = useRef("");
  const latestFamilyIdRef = useRef("");

  async function loadFirstPage(action: string, familyId: string): Promise<void> {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    latestActionRef.current = action;
    latestFamilyIdRef.current = familyId;
    setPhase("loading");
    setErrorMessage(null);
    setLoadingMore(false);
    setLoadMoreError(null);
    const envelope = await requestEvents({
      action: action.length > 0 ? action : undefined,
      familyId: familyId.length > 0 ? familyId : undefined,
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
    setAppliedFamilyId(familyId);
    setPhase("idle");
  }

  function applyFilter(): void {
    void loadFirstPage(actionInput.trim(), familyIdInput.trim());
  }

  function clearFilter(): void {
    setActionInput("");
    setFamilyIdInput("");
    void loadFirstPage("", "");
  }

  function retry(): void {
    void loadFirstPage(latestActionRef.current, latestFamilyIdRef.current);
  }

  async function loadMore(): Promise<void> {
    if (!pageInfo.nextCursor || loadingMore || phase === "loading") return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestEvents({
      action: appliedAction.length > 0 ? appliedAction : undefined,
      familyId: appliedFamilyId.length > 0 ? appliedFamilyId : undefined,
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
    familyIdInput,
    appliedFamilyId,
    phase,
    errorMessage,
    loadingMore,
    loadMoreError,
    setActionInput,
    setFamilyIdInput,
    applyFilter,
    clearFilter,
    retry,
    loadMore,
  };
}
