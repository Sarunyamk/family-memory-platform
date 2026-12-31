/** K2 replay returns only non-secret metadata; never re-send link/code. */
export function redactIssuedRecoveryForReplay(data: unknown): unknown {
  if (!data || typeof data !== "object") return undefined;
  const record = data as Record<string, unknown>;
  return {
    recoveryId: record["recoveryId"],
    userId: record["userId"],
    username: record["username"],
    expiresAt: record["expiresAt"],
  };
}
