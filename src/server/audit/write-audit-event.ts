import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { redactAuditChangeSummary } from "./redact-audit-summary";

type AuditCreateClient = {
  auditEvent: {
    create(args: { data: Prisma.AuditEventUncheckedCreateInput }): Promise<unknown>;
  };
};

export type AuditEventInput = {
  action: string;
  actorUserId?: string | null;
  actorRoleSummary?: string | null;
  familyId?: string | null;
  groupId?: string | null;
  targetType: string;
  targetId: string;
  outcome: "success" | "denied" | "failed";
  reason?: string | null;
  requestId: string;
  changeSummary?: Prisma.InputJsonValue | null;
};

/**
 * Appends an audit event inside the caller's transaction/client. Callers must
 * never put secrets, tokens, passphrases or private content into changeSummary.
 */
export async function writeAuditEvent(
  db: AuditCreateClient,
  event: AuditEventInput,
): Promise<void> {
  const sanitizedSummary = redactAuditChangeSummary(event.changeSummary);
  await db.auditEvent.create({
    data: {
      id: randomUUID(),
      action: event.action,
      actorUserId: event.actorUserId ?? null,
      actorRoleSummary: event.actorRoleSummary ?? null,
      familyId: event.familyId ?? null,
      groupId: event.groupId ?? null,
      targetType: event.targetType,
      targetId: event.targetId,
      outcome: event.outcome,
      reason: event.reason ?? null,
      requestId: event.requestId,
      changeSummary:
        sanitizedSummary === undefined ? undefined : (sanitizedSummary as Prisma.InputJsonValue),
    },
  });
}
