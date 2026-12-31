"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/text-field";
import { AUDIT_OUTCOME_META, FAMILY_AUDIT_CONTENT } from "../constants/audit-content";
import { useFamilyAuditExplorer } from "../hooks/use-family-audit-explorer";
import type { AuditEventView, AuditPageInfo } from "../types";
import { formatAuditChangeSummary } from "../utils/format-audit-change-summary";
import { formatAuditOccurredAt } from "../utils/format-audit-occurred-at";
import { resolveAuditRoleLabel } from "../utils/resolve-audit-role-label";

function FamilyAuditEventCard({ event, timeZone }: { event: AuditEventView; timeZone: string }) {
  const outcome = AUDIT_OUTCOME_META[event.outcome];
  const actorLabel = event.actorUserId ?? FAMILY_AUDIT_CONTENT.systemActorLabel;
  const roleLabel = resolveAuditRoleLabel(event.actorRoleSummary);
  return (
    <li>
      <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge tone={outcome.tone}>{outcome.label}</Badge>
            <span className="break-all font-serif text-label font-semibold text-foreground">
              {event.action}
            </span>
          </div>
          <time dateTime={event.occurredAt} className="text-meta text-muted">
            {formatAuditOccurredAt(event.occurredAt, timeZone)}
          </time>
        </div>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
          <dt className="font-medium text-muted">{FAMILY_AUDIT_CONTENT.targetLabel}</dt>
          <dd className="break-all text-ink-2">{`${event.targetType} · ${event.targetId}`}</dd>
          <dt className="font-medium text-muted">{FAMILY_AUDIT_CONTENT.actorLabel}</dt>
          <dd className="break-all text-ink-2">
            {`${actorLabel}${roleLabel ? ` (${roleLabel})` : ""}`}
          </dd>
          {event.reason ? (
            <>
              <dt className="font-medium text-muted">{FAMILY_AUDIT_CONTENT.reasonLabel}</dt>
              <dd className="break-words text-ink-2">{event.reason}</dd>
            </>
          ) : null}
          <dt className="font-medium text-muted">{FAMILY_AUDIT_CONTENT.requestIdLabel}</dt>
          <dd className="break-all text-ink-2">{event.requestId}</dd>
        </dl>
        {event.changeSummary !== null && event.changeSummary !== undefined ? (
          <details className="rounded-md border border-border bg-background/50 px-3 py-2">
            <summary className="cursor-pointer text-meta font-medium text-primary">
              {FAMILY_AUDIT_CONTENT.changeSummaryLabel}
            </summary>
            <pre className="mt-2 whitespace-pre-wrap break-words text-meta text-ink-2">
              {formatAuditChangeSummary(event.changeSummary)}
            </pre>
          </details>
        ) : null}
      </article>
    </li>
  );
}

export function FamilyAuditExplorer({
  familyId,
  timeZone,
  initialEvents,
  initialPageInfo,
}: {
  familyId: string;
  timeZone: string;
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
}) {
  const audit = useFamilyAuditExplorer({
    familyId,
    initialEvents,
    initialPageInfo,
  });
  const showLoading = audit.phase === "loading";
  const showError = audit.phase === "error";
  const showIdle = audit.phase === "idle";
  const showEmpty = showIdle && audit.events.length === 0;
  const showList = showIdle && audit.events.length > 0;
  const hasActiveFilter = audit.appliedAction.length > 0;
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_AUDIT_CONTENT.filterTitle}</CardTitle>
          <CardDescription>{FAMILY_AUDIT_CONTENT.filterDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              audit.applyFilter();
            }}
          >
            <TextField
              containerClassName="flex-1"
              id="family-audit-action-filter"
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
            <div className="flex flex-wrap gap-2 pb-0.5">
              <Button type="submit" disabled={showLoading}>
                {FAMILY_AUDIT_CONTENT.applyLabel}
              </Button>
              {audit.actionInput.length > 0 || hasActiveFilter ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={showLoading}
                  onClick={audit.clearFilter}
                >
                  {FAMILY_AUDIT_CONTENT.clearLabel}
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
      {showIdle ? (
        <p className="text-meta text-muted">
          {`${FAMILY_AUDIT_CONTENT.resultCountPrefix} ${audit.events.length} ${FAMILY_AUDIT_CONTENT.resultCountSuffix}`}
        </p>
      ) : null}
      {showLoading ? (
        <p role="status" className="text-meta text-muted">
          {FAMILY_AUDIT_CONTENT.loading}
        </p>
      ) : null}
      {showError ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col items-start gap-3 rounded-lg border border-danger/40 bg-danger-soft/40 p-4"
        >
          <p className="font-serif text-h3 font-semibold text-foreground">
            {FAMILY_AUDIT_CONTENT.errorTitle}
          </p>
          <p className="text-meta font-medium text-danger">{audit.errorMessage}</p>
          <Button type="button" variant="secondary" onClick={audit.retry}>
            {FAMILY_AUDIT_CONTENT.retryLabel}
          </Button>
        </div>
      ) : null}
      {showEmpty ? (
        <EmptyState
          title={FAMILY_AUDIT_CONTENT.emptyTitle}
          description={
            hasActiveFilter
              ? FAMILY_AUDIT_CONTENT.emptyFilteredDescription
              : FAMILY_AUDIT_CONTENT.emptyAllDescription
          }
        />
      ) : null}
      {showList ? (
        <>
          <ol className="flex flex-col gap-3">
            {audit.events.map((event) => (
              <FamilyAuditEventCard key={event.auditEventId} event={event} timeZone={timeZone} />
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
