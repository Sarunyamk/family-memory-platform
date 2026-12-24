export function computeQuotaRemaining(used: number, ceiling: number): number {
  return Math.max(0, ceiling - Math.max(0, used));
}

export function canCreateQuotaItem(used: number, ceiling: number): boolean {
  return Math.max(0, used) < Math.max(0, ceiling);
}

/**
 * A direct quota adjustment closes a pending request as "received" only when
 * the granted ceiling reaches or exceeds the requested total.
 */
export function doesCeilingSatisfyRequest(requestedCeiling: number, newCeiling: number): boolean {
  return newCeiling >= requestedCeiling;
}

export function computeStorageRemainingBytes(
  ceilingBytes: bigint | null,
  usedBytes: bigint,
  reservedBytes: bigint,
  pendingCleanupBytes: bigint,
): bigint | null {
  if (ceilingBytes === null) return null;
  const tracked = usedBytes + reservedBytes + pendingCleanupBytes;
  return ceilingBytes > tracked ? ceilingBytes - tracked : 0n;
}
