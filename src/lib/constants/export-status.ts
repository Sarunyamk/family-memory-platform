import type { ExportFormat, ExportKind, ExportStatus } from "@/domain/constants/exports";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export const EXPORT_STATUS_META: Record<ExportStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "รอดำเนินการ", tone: "warning" },
  processing: { label: "กำลังสร้างไฟล์", tone: "primary" },
  ready: { label: "พร้อมดาวน์โหลด", tone: "success" },
  failed: { label: "ล้มเหลว", tone: "danger" },
  expired: { label: "หมดอายุแล้ว", tone: "neutral" },
};

export const EXPORT_KIND_LABELS: Record<ExportKind, string> = {
  user: "ข้อมูลส่วนตัวของผู้ใช้",
  family: "ข้อมูลครอบครัว",
  tree_pdf: "แผนภาพผังครอบครัว (PDF)",
};

export const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  zip: "ZIP",
  pdf: "PDF",
};
