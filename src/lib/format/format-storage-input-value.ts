import { STORAGE_UNIT_BYTES, type StorageUnit } from "@/lib/constants/storage-units";

export type StorageInputValue = {
  value: string;
  unit: StorageUnit;
};

/** Prefills MB/GB decimal inputs (up to 2 decimals) from stored integer bytes. */
export function formatStorageInputValue(bytes: number): StorageInputValue {
  const normalized = Number.isFinite(bytes) ? Math.max(0, Math.trunc(bytes)) : 0;
  const unit: StorageUnit = normalized >= STORAGE_UNIT_BYTES.GB ? "GB" : "MB";
  const unitSize = STORAGE_UNIT_BYTES[unit];
  const rawHundredths = (BigInt(normalized) * 100n + BigInt(unitSize / 2)) / BigInt(unitSize);
  const hundredths = normalized > 0 && rawHundredths === 0n ? 1n : rawHundredths;
  const whole = hundredths / 100n;
  const remainder = hundredths % 100n;
  const fraction =
    remainder === 0n ? "" : `.${remainder.toString().padStart(2, "0").replace(/0+$/, "")}`;
  return { value: `${whole.toString()}${fraction}`, unit };
}
