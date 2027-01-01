import type { PrivacyRequestState, PrivacyRequestType } from "@/domain/constants/privacy";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export const PRIVACY_REQUEST_STATE_META: Record<
  PrivacyRequestState,
  { label: string; tone: BadgeTone }
> = {
  received: { label: "รับเรื่องแล้ว", tone: "primary" },
  triage: { label: "กำลังคัดกรอง", tone: "accent" },
  awaiting_requester: { label: "รอข้อมูลเพิ่มเติม", tone: "warning" },
  in_progress: { label: "กำลังดำเนินการ", tone: "primary" },
  resolved: { label: "เสร็จสิ้น", tone: "success" },
  rejected: { label: "ไม่อนุมัติ", tone: "danger" },
  withdrawn: { label: "ยกเลิกแล้ว", tone: "neutral" },
};

export const PRIVACY_REQUEST_TYPE_LABELS: Record<PrivacyRequestType, string> = {
  access_export: "ขอสำเนาข้อมูล",
  correction: "ขอแก้ไขข้อมูล",
  deletion: "ขอลบข้อมูล",
  hide: "ขอซ่อนเนื้อหา",
  consent_withdraw: "ถอนความยินยอม",
  other: "อื่น ๆ",
};
