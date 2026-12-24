export function redactIssuedInvitationForReplay(data: unknown): unknown {
  if (!data || typeof data !== "object") return undefined;
  const record = data as Record<string, unknown>;
  return {
    invitationId: record["invitationId"],
    expiresAt: record["expiresAt"],
  };
}
