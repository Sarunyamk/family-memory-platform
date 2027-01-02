"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/text-field";
import { AUDIT_AUTO_REFRESH_INTERVAL_MS, FAMILY_AUDIT_CONTENT } from "../constants/audit-content";
import { useAuditExplorer, type AuditPageRequester } from "../hooks/use-audit-explorer";
import type { AuditEventView, AuditFilterValues, AuditPageInfo } from "../types";
import { focusAuditFilterField } from "../utils/focus-audit-filter-field";
import { AuditEventCard } from "./audit-event-card";

export function AuditExplorer({
  timeZone,
  initialEvents,
  initialPageInfo,
  initialFilters,
  requestEvents,
  filterIdPrefix,
  emptyAllDescription,
  showFamilyFilter = false,
}: {
  timeZone: string;
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
  initialFilters?: AuditFilterValues;
  requestEvents: AuditPageRequester;
  filterIdPrefix: string;
  emptyAllDescription: string;
  showFamilyFilter?: boolean;
}) {
  const audit = useAuditExplorer({
    timeZone,
    initialEvents,
    initialPageInfo,
    initialFilters,
    requestEvents,
  });
  const showLoading = audit.phase === "loading";
  const showError = audit.phase === "error";
  const showIdle = audit.phase === "idle";
  const showEmpty = showIdle && audit.events.length === 0;
  const showList = showIdle && audit.events.length > 0;
  const hasActiveFilter =
    audit.appliedAction.length > 0 ||
    audit.appliedFamilyId.length > 0 ||
    audit.appliedFrom.length > 0 ||
    audit.appliedTo.length > 0;
  const hasDraftFilter =
    audit.actionInput.length > 0 ||
    audit.familyIdInput.length > 0 ||
    audit.fromInput.length > 0 ||
    audit.toInput.length > 0;
  const filterId = `${filterIdPrefix}-action-filter`;
  const familyFilterId = `${filterIdPrefix}-family-filter`;
  const fromFilterId = `${filterIdPrefix}-from-filter`;
  const toFilterId = `${filterIdPrefix}-to-filter`;
  const filterFieldIds = {
    familyId: familyFilterId,
    from: fromFilterId,
    to: toFilterId,
  } as const;
  const focusAfterClearRef = useRef(false);
  const focusAfterRetryRef = useRef(false);
  const retryButtonRef = useRef<HTMLButtonElement>(null);
  const refreshButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const shouldFocus = focusAfterClearRef.current && audit.phase === "idle";
    focusAfterClearRef.current = shouldFocus ? false : focusAfterClearRef.current;
    focusAuditFilterField(shouldFocus ? filterId : "");
  }, [audit.phase, filterId]);
  useEffect(() => {
    const shouldFocusRetry = audit.phase === "error" && retryButtonRef.current !== null;
    const shouldFocusRefresh =
      audit.phase === "idle" && focusAfterRetryRef.current && refreshButtonRef.current !== null;
    focusAfterRetryRef.current = audit.phase === "idle" ? false : focusAfterRetryRef.current;
    (shouldFocusRetry
      ? retryButtonRef.current
      : shouldFocusRefresh
        ? refreshButtonRef.current
        : null
    )?.focus();
  }, [audit.phase]);
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_AUDIT_CONTENT.filterTitle}</CardTitle>
          <CardDescription>{FAMILY_AUDIT_CONTENT.filterDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const invalidField = audit.applyFilter();
              focusAuditFilterField(invalidField ? filterFieldIds[invalidField] : "");
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                id={filterId}
                label={FAMILY_AUDIT_CONTENT.filterLabel}
                placeholder={FAMILY_AUDIT_CONTENT.filterPlaceholder}
                hint={FAMILY_AUDIT_CONTENT.filterHint}
                maxLength={100}
                autoComplete="off"
                spellCheck={false}
                disabled={showLoading}
                value={audit.actionInput}
                onChange={(event) => audit.setActionInput(event.target.value)}
              />
              {showFamilyFilter ? (
                <TextField
                  id={familyFilterId}
                  label={FAMILY_AUDIT_CONTENT.familyFilterLabel}
                  placeholder={FAMILY_AUDIT_CONTENT.familyFilterPlaceholder}
                  hint={FAMILY_AUDIT_CONTENT.familyFilterHint}
                  error={audit.familyIdError ?? undefined}
                  maxLength={36}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={showLoading}
                  value={audit.familyIdInput}
                  onChange={(event) => audit.setFamilyIdInput(event.target.value)}
                  onBlur={() => audit.markFieldTouched("familyId")}
                />
              ) : null}
              <TextField
                id={fromFilterId}
                type="datetime-local"
                label={FAMILY_AUDIT_CONTENT.fromFilterLabel}
                hint={`${FAMILY_AUDIT_CONTENT.fromFilterHintPrefix}${timeZone}${FAMILY_AUDIT_CONTENT.fromFilterHintSuffix}`}
                error={audit.fromError ?? undefined}
                disabled={showLoading}
                value={audit.fromInput}
                onChange={(event) => audit.setFromInput(event.target.value)}
                onBlur={() => audit.markFieldTouched("from")}
              />
              <TextField
                id={toFilterId}
                type="datetime-local"
                label={FAMILY_AUDIT_CONTENT.toFilterLabel}
                hint={`${FAMILY_AUDIT_CONTENT.toFilterHintPrefix}${timeZone}${FAMILY_AUDIT_CONTENT.toFilterHintSuffix}`}
                error={audit.toError ?? undefined}
                disabled={showLoading}
                value={audit.toInput}
                onChange={(event) => audit.setToInput(event.target.value)}
                onBlur={() => audit.markFieldTouched("to")}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={showLoading}>
                {FAMILY_AUDIT_CONTENT.applyLabel}
              </Button>
              {hasDraftFilter || hasActiveFilter ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={showLoading}
                  onClick={() => {
                    focusAfterClearRef.current = true;
                    audit.clearFilter();
                  }}
                >
                  {FAMILY_AUDIT_CONTENT.clearLabel}
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
      {showError ? null : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {showIdle ? (
            <p className="text-meta text-muted">
              {`${FAMILY_AUDIT_CONTENT.resultCountPrefix} ${audit.events.length} ${FAMILY_AUDIT_CONTENT.resultCountSuffix}`}
            </p>
          ) : (
            <p role="status" className="text-meta text-muted">
              {FAMILY_AUDIT_CONTENT.loading}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor={`${filterIdPrefix}-auto-refresh`}
              className="flex min-h-12 cursor-pointer items-center gap-2 text-meta text-muted"
            >
              <input
                id={`${filterIdPrefix}-auto-refresh`}
                type="checkbox"
                className="size-5 shrink-0 rounded border-input-border accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                checked={audit.autoRefresh}
                onChange={(event) => audit.setAutoRefresh(event.target.checked)}
              />
              <span>
                {`${FAMILY_AUDIT_CONTENT.autoRefreshLabelPrefix}${AUDIT_AUTO_REFRESH_INTERVAL_MS / 1000}${FAMILY_AUDIT_CONTENT.autoRefreshLabelSuffix}`}
              </span>
            </label>
            <Button
              ref={refreshButtonRef}
              type="button"
              variant="secondary"
              onClick={audit.refresh}
            >
              {showLoading
                ? FAMILY_AUDIT_CONTENT.refreshingLabel
                : FAMILY_AUDIT_CONTENT.refreshLabel}
            </Button>
          </div>
        </div>
      )}
      {showError ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col items-start gap-3 rounded-lg border border-danger/40 bg-danger-soft/40 p-4"
        >
          <p className="font-serif text-h3 font-semibold text-foreground">
            {FAMILY_AUDIT_CONTENT.errorTitle}
          </p>
          <p className="text-meta font-medium text-danger">{audit.errorMessage}</p>
          <Button
            ref={retryButtonRef}
            type="button"
            variant="secondary"
            onClick={() => {
              focusAfterRetryRef.current = true;
              audit.retry();
            }}
          >
            {FAMILY_AUDIT_CONTENT.retryLabel}
          </Button>
        </div>
      ) : null}
      {showEmpty ? (
        <EmptyState
          title={FAMILY_AUDIT_CONTENT.emptyTitle}
          description={
            hasActiveFilter ? FAMILY_AUDIT_CONTENT.emptyFilteredDescription : emptyAllDescription
          }
        />
      ) : null}
      {showList ? (
        <>
          <ol className="flex flex-col gap-3">
            {audit.events.map((event) => (
              <AuditEventCard key={event.auditEventId} event={event} timeZone={timeZone} />
            ))}
          </ol>
          {audit.loadMoreError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2 text-meta font-medium text-danger"
            >
              <span>{`${FAMILY_AUDIT_CONTENT.loadMoreErrorPrefix}${audit.loadMoreError}`}</span>
              <Button
                type="button"
                variant="secondary"
                disabled={audit.loadingMore}
                onClick={() => {
                  void audit.loadMore();
                }}
              >
                {FAMILY_AUDIT_CONTENT.retryLoadMoreLabel}
              </Button>
            </div>
          ) : null}
          {audit.pageInfo.hasMore ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                disabled={audit.loadingMore}
                onClick={() => {
                  void audit.loadMore();
                }}
              >
                {audit.loadingMore
                  ? FAMILY_AUDIT_CONTENT.loadingMoreLabel
                  : FAMILY_AUDIT_CONTENT.loadMoreLabel}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
