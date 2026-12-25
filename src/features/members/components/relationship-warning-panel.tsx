"use client";

import { Button } from "@/components/ui/button";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";

export type RelationshipWarningPanelProps = {
  title?: string;
  messages: readonly string[];
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Explicit confirmation for server relationship warnings (CONFIRM_REQUIRED). */
export function RelationshipWarningPanel({
  title = MEMBER_RELATIONSHIP_CONTENT.warnings.title,
  messages,
  busy = false,
  onConfirm,
  onCancel,
}: RelationshipWarningPanelProps) {
  const content = MEMBER_RELATIONSHIP_CONTENT.warnings;
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning-soft/40 p-3 text-meta text-ink-2"
    >
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-foreground">{title}</p>
        <p>{content.description}</p>
      </div>
      <ul className="list-disc space-y-1 pl-5">
        {messages.map((message, index) => (
          <li key={`${index}-${message}`}>{message}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" disabled={busy} onClick={onConfirm}>
          {content.confirm}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
          {content.cancel}
        </Button>
      </div>
    </div>
  );
}
