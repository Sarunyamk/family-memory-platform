"use client";

import { Badge } from "@/components/ui/badge";
import { AUDIT_OUTCOME_META, FAMILY_AUDIT_CONTENT } from "../constants/audit-content";
import type { AuditEventView } from "../types";
import { formatAuditChangeSummary } from "../utils/format-audit-change-summary";
import { formatAuditOccurredAt } from "../utils/format-audit-occurred-at";
import { resolveAuditRoleLabel } from "../utils/resolve-audit-role-label";

export function AuditEventCard({ event, timeZone }: { event: AuditEventView; timeZone: string }) {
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
