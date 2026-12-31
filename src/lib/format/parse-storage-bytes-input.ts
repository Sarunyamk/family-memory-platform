import { STORAGE_UNIT_BYTES, type StorageUnit } from "@/lib/constants/storage-units";

export type StorageBytesInputMessages = {
  required: string;
  invalid: string;
  tooLarge: string;
};

export type StorageBytesParseResult = { ok: true; bytes: number } | { ok: false; message: string };

const DECIMAL_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

/** Parses a decimal MB/GB input (max 2 decimals) into integer bytes. */
export function parseStorageBytesInput(
  raw: string,
  unit: StorageUnit,
  messages: StorageBytesInputMessages,
): StorageBytesParseResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: false, message: messages.required };
  const match = DECIMAL_PATTERN.exec(trimmed);
  if (!match) return { ok: false, message: messages.invalid };
  const wholePart = match[1] ?? "0";
  const fractionPart = (match[2] ?? "").padEnd(2, "0");
  const hundredths = BigInt(wholePart) * 100n + BigInt(fractionPart);
  const bytes = hundredths * BigInt(STORAGE_UNIT_BYTES[unit] / 100);
  if (bytes > BigInt(Number.MAX_SAFE_INTEGER)) {
    return { ok: false, message: messages.tooLarge };
  }
  return { ok: true, bytes: Number(bytes) };
}
