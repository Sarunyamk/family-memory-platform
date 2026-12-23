import { AUTH_POLICY, AUTH_SESSION_POLICY } from "@/domain/constants/auth";

export type SessionPolicyWindow = {
  rememberDevice: boolean;
  absoluteExpiresAt: Date;
  idleExpiresAt: Date;
  lastActivityAt: Date;
};

export type SessionPolicyEvaluation =
  | {
      active: true;
      nextIdleExpiresAt: Date;
      cappedByAbsolute: boolean;
    }
  | {
      active: false;
      reason: "absolute_expired" | "idle_expired";
    };

export function computeSessionPolicy(rememberDevice: boolean, issuedAt: Date): SessionPolicyWindow {
  const limits = rememberDevice
    ? AUTH_SESSION_POLICY.remembered
    : AUTH_SESSION_POLICY.nonRemembered;
  return {
    rememberDevice,
    absoluteExpiresAt: new Date(issuedAt.getTime() + limits.absoluteMs),
    idleExpiresAt: new Date(issuedAt.getTime() + limits.idleMs),
    lastActivityAt: issuedAt,
  };
}

export function isRememberedSessionLifetime(createdAt: Date, expiresAt: Date): boolean {
  const lifetimeMs = expiresAt.getTime() - createdAt.getTime();
  return lifetimeMs >= AUTH_POLICY.rememberedSessionMinLifetimeMs;
}

export function evaluateSessionPolicy(
  policy: Pick<SessionPolicyWindow, "rememberDevice" | "absoluteExpiresAt" | "idleExpiresAt">,
  now: Date,
): SessionPolicyEvaluation {
  const nowMs = now.getTime();
  const absoluteMs = policy.absoluteExpiresAt.getTime();
  const idleMs = policy.idleExpiresAt.getTime();

  if (nowMs >= absoluteMs) return { active: false, reason: "absolute_expired" };
  if (nowMs >= idleMs) return { active: false, reason: "idle_expired" };

  const limits = policy.rememberDevice
    ? AUTH_SESSION_POLICY.remembered
    : AUTH_SESSION_POLICY.nonRemembered;
  const candidateIdleMs = nowMs + limits.idleMs;
  const nextIdleMs = Math.min(candidateIdleMs, absoluteMs);

  return {
    active: true,
    nextIdleExpiresAt: new Date(nextIdleMs),
    cappedByAbsolute: candidateIdleMs > absoluteMs,
  };
}

export function isFreshSession(createdAt: Date, now: Date, windowSeconds: number): boolean {
  return now.getTime() - createdAt.getTime() < windowSeconds * 1000;
}
