import type { PrismaClient } from "@/generated/prisma/client";
import {
  computeSessionPolicy,
  evaluateSessionPolicy,
  isRememberedSessionLifetime,
} from "@/domain/auth/session-policy";

export type SessionLifetime = {
  id: string;
  createdAt: Date;
  expiresAt: Date;
};

export type SessionPolicyStatus =
  | { active: true }
  | { active: false; reason: "missing_session" | "absolute_expired" | "idle_expired" };

export async function initializeSessionPolicy(
  db: PrismaClient,
  session: SessionLifetime,
): Promise<void> {
  const rememberDevice = isRememberedSessionLifetime(session.createdAt, session.expiresAt);
  const policy = computeSessionPolicy(rememberDevice, session.createdAt);

  await db.$transaction([
    db.sessionPolicy.upsert({
      where: { sessionId: session.id },
      create: {
        sessionId: session.id,
        rememberDevice: policy.rememberDevice,
        absoluteExpiresAt: policy.absoluteExpiresAt,
        idleExpiresAt: policy.idleExpiresAt,
        lastActivityAt: policy.lastActivityAt,
      },
      update: {
        rememberDevice: policy.rememberDevice,
        absoluteExpiresAt: policy.absoluteExpiresAt,
        idleExpiresAt: policy.idleExpiresAt,
        lastActivityAt: policy.lastActivityAt,
      },
    }),
    db.session.update({
      where: { id: session.id },
      data: { expiresAt: policy.absoluteExpiresAt },
    }),
  ]);
}

export async function enforceSessionPolicy(
  db: PrismaClient,
  sessionId: string,
  now: Date = new Date(),
): Promise<SessionPolicyStatus> {
  const session = await db.session.findUnique({
    where: { id: sessionId },
    include: { policy: true },
  });
  if (!session) return { active: false, reason: "missing_session" };

  if (!session.policy) {
    await initializeSessionPolicy(db, {
      id: session.id,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    });
  }

  const current = await db.sessionPolicy.findUnique({ where: { sessionId } });
  if (!current) return { active: false, reason: "missing_session" };

  const evaluation = evaluateSessionPolicy(
    {
      rememberDevice: current.rememberDevice,
      absoluteExpiresAt: current.absoluteExpiresAt,
      idleExpiresAt: current.idleExpiresAt,
    },
    now,
  );

  if (!evaluation.active) {
    // Revoked/expired sessions are removed so Better Auth cannot revive them.
    await db.session.deleteMany({ where: { id: sessionId } });
    return { active: false, reason: evaluation.reason };
  }

  await db.sessionPolicy.update({
    where: { sessionId },
    data: {
      idleExpiresAt: evaluation.nextIdleExpiresAt,
      lastActivityAt: now,
    },
  });

  return { active: true };
}
