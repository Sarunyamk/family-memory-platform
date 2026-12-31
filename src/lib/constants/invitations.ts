import type { BadgeTone } from "@/lib/constants/ui/badge";

export type InvitationDisplayStatus = "pending" | "expired" | "accepted" | "declined" | "revoked";

export const INVITATION_STATUS_META: Record<
  InvitationDisplayStatus,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: "รอตอบรับ", tone: "warning" },
  expired: { label: "หมดอายุ", tone: "neutral" },
  accepted: { label: "ตอบรับแล้ว", tone: "success" },
  declined: { label: "ปฏิเสธแล้ว", tone: "danger" },
  revoked: { label: "ถูกเพิกถอน", tone: "neutral" },
};

export const ISSUED_INVITATION_CONTENT = {
  title: "คำเชิญถูกออกแล้ว",
  onceNote: "ลิงก์และรหัสเปิดใช้งานจะแสดงเพียงครั้งเดียวในหน้านี้ ไม่สามารถดูซ้ำได้",
  linkLabel: "ลิงก์คำเชิญ",
  codeLabel: "รหัสเปิดใช้งาน",
  expiresLabel: "หมดอายุ",
  dismissLabel: "ซ่อนข้อมูลคำเชิญ",
} as const;
