import type { QuotaRequestStatus } from "@/domain/constants/quotas";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export const STORAGE_REQUEST_STATUS_META: Record<
  QuotaRequestStatus,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: "รอพิจารณา", tone: "warning" },
  approved: { label: "อนุมัติแล้ว", tone: "success" },
  rejected: { label: "ปฏิเสธแล้ว", tone: "danger" },
  cancelled: { label: "ยกเลิกแล้ว", tone: "neutral" },
  received: { label: "ได้รับพื้นที่แล้ว", tone: "primary" },
};
