export const STORAGE_UNITS = ["MB", "GB"] as const;
export type StorageUnit = (typeof STORAGE_UNITS)[number];

export const STORAGE_UNIT_BYTES = {
  MB: 1_000_000,
  GB: 1_000_000_000,
} as const satisfies Record<StorageUnit, number>;
