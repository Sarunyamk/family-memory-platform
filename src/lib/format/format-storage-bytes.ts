import { STORAGE_UNIT_BYTES } from "@/lib/constants/storage-units";

function formatGroupedInteger(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Formats stored bytes as decimal MB/GB (D5b) with up to two decimal places
 * plus exact bytes; values below 1 MB show exact bytes only.
 */
export function formatStorageBytes(bytes: number): string {
  const normalized = Number.isFinite(bytes) ? Math.max(0, Math.trunc(bytes)) : 0;
  const exact = `${formatGroupedInteger(normalized.toString())} ไบต์`;
  if (normalized < STORAGE_UNIT_BYTES.MB) return exact;
  const useGb = normalized >= STORAGE_UNIT_BYTES.GB;
  const unitSize = useGb ? STORAGE_UNIT_BYTES.GB : STORAGE_UNIT_BYTES.MB;
  const unitLabel = useGb ? "GB" : "MB";
  const hundredths = (BigInt(normalized) * 100n + BigInt(unitSize / 2)) / BigInt(unitSize);
  const whole = hundredths / 100n;
  const remainder = hundredths % 100n;
  const fraction =
    remainder === 0n ? "" : `.${remainder.toString().padStart(2, "0").replace(/0+$/, "")}`;
  return `${whole.toString()}${fraction} ${unitLabel} (${exact})`;
}
