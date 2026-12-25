export type MemoryTagGuardState = {
  selfUntaggedAt: Date | null;
  reconsentedAt: Date | null;
};

/**
 * After a Member self-untags from a Memory, creator/Family Owner cannot tag
 * them back until a fresh consent timestamp at or after the latest self-untag.
 */
export function isMemoryRetagBlocked(guard: MemoryTagGuardState | null): boolean {
  if (!guard || !guard.selfUntaggedAt) return false;
  if (!guard.reconsentedAt) return true;
  return guard.reconsentedAt.getTime() < guard.selfUntaggedAt.getTime();
}
