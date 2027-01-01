import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";

export function formatOptionalPrivacyDate(value: string | null, emptyValue: string): string {
  return value ? formatBangkokDateTime(value) : emptyValue;
}
