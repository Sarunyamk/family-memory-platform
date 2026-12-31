import { MAX_QUOTA_CEILING } from "@/domain/constants/quotas";

export type QuotaCeilingParseResult = { ok: true; value: number } | { ok: false; message: string };

export function parseQuotaCeilingInput(
  raw: string,
  messages: { required: string; invalid: string },
): QuotaCeilingParseResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: false, message: messages.required };
  if (!/^\d+$/.test(trimmed)) return { ok: false, message: messages.invalid };
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value > MAX_QUOTA_CEILING) {
    return { ok: false, message: messages.invalid };
  }
  return { ok: true, value };
}
