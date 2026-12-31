/** K2 replay returns metadata only; plaintext recovery codes are never resent. */
export function redactIssuedUserRecoveryCodesForReplay(data: unknown): unknown {
  if (!data || typeof data !== "object") return undefined;
  const record = data as Record<string, unknown>;
  return {
    count: record["count"],
    createdAt: record["createdAt"],
  };
}
