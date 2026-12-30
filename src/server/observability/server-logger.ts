const FORBIDDEN_KEY_PATTERN =
  /(passphrase|password|secret|token|hash|recoverycode|activationcode|signedurl|downloadtoken|cookie|sessionid|authorization|bearer|credential|csrf|signature|apikey)/i;

const MAX_DEPTH = 6;
const MAX_STRING_LENGTH = 500;

export type ServerLogLevel = "info" | "warn" | "error";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeString(value: string): string {
  if (/^\s*bearer\s+\S+/i.test(value)) return "[REDACTED]";
  if (/^https?:\/\//i.test(value)) {
    const queryIndex = value.indexOf("?");
    if (queryIndex >= 0) return `${value.slice(0, queryIndex)}?[REDACTED]`;
  }
  if (value.length > MAX_STRING_LENGTH) return `${value.slice(0, MAX_STRING_LENGTH)}…`;
  return value;
}

function sanitizeValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (depth > MAX_DEPTH) return "[TRUNCATED]";
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") return sanitizeString(value);
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    const code = (value as { code?: unknown }).code;
    return {
      name: value.name,
      ...(typeof code === "string" || typeof code === "number" ? { code } : {}),
    };
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) return "[CIRCULAR]";
    seen.add(value);
    const result = value.map((item) => sanitizeValue(item, depth + 1, seen));
    seen.delete(value);
    return result;
  }
  if (isRecord(value)) {
    if (seen.has(value)) return "[CIRCULAR]";
    seen.add(value);
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEY_PATTERN.test(key)) continue;
      if (child === undefined) continue;
      result[key] = sanitizeValue(child, depth + 1, seen);
    }
    seen.delete(value);
    return result;
  }
  return null;
}

/**
 * Recursive redaction for structured server log context. Removes secret/PII
 * field names, strips query strings from URLs, collapses Bearer values, and
 * keeps only Error name/code (never message or stack).
 */
export function redactLogContext(context: Record<string, unknown>): Record<string, unknown> {
  const sanitized = sanitizeValue(context, 0, new WeakSet());
  return isRecord(sanitized) ? sanitized : {};
}

export function buildServerLogEntry(input: {
  level: ServerLogLevel;
  event: string;
  context?: Record<string, unknown>;
  timestamp?: string;
}): string {
  const safeContext = redactLogContext(input.context ?? {});
  return JSON.stringify({
    ...safeContext,
    timestamp: input.timestamp ?? new Date().toISOString(),
    level: input.level,
    event: input.event,
  });
}

export function logServerInfo(event: string, context?: Record<string, unknown>): void {
  console.info(buildServerLogEntry({ level: "info", event, context }));
}

export function logServerWarn(event: string, context?: Record<string, unknown>): void {
  console.warn(buildServerLogEntry({ level: "warn", event, context }));
}

export function logServerError(event: string, context?: Record<string, unknown>): void {
  console.error(buildServerLogEntry({ level: "error", event, context }));
}
