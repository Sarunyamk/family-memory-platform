const FORBIDDEN_KEY_PATTERN =
  /(passphrase|password|secret|token|hash|recoverycode|activationcode|signedurl|downloadtoken|cookie|sessionid)/i;

const MAX_DEPTH = 8;

function sanitizeValue(value: unknown, depth: number): unknown {
  if (depth > MAX_DEPTH) return "[TRUNCATED]";
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") return value.length > 4000 ? `${value.slice(0, 4000)}…` : value;
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item, depth + 1));
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(record)) {
      if (FORBIDDEN_KEY_PATTERN.test(key)) continue;
      if (child === undefined) continue;
      result[key] = sanitizeValue(child, depth + 1);
    }
    return result;
  }
  return null;
}

/**
 * Defensive redaction for audit changeSummary on write and read. Removes
 * secret-bearing key names recursively while preserving non-secret metadata.
 */
export function redactAuditChangeSummary(value: unknown): unknown {
  if (value === undefined || value === null) return value;
  return sanitizeValue(value, 0);
}
