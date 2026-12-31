import type { BadgeTone } from "@/lib/constants/ui/badge";
import type { AdminRecoveryStatus } from "../types";

export const ADMIN_RECOVERY_STATUS_META: Record<
  AdminRecoveryStatus,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: "รอใช้", tone: "warning" },
  expired: { label: "หมดอายุ", tone: "neutral" },
  used: { label: "ใช้แล้ว", tone: "success" },
  revoked: { label: "ถูกเพิกถอน", tone: "neutral" },
};

export const ADMIN_RECOVERY_CONTENT = {
  listTitle: "ลิงก์กู้คืนบัญชี",
  listDescription:
    "ลิงก์และรหัสกู้คืนล่าสุด (ไม่แสดง token หรือรหัสที่เก็บแบบ hash) ออกรหัสกู้คืนได้เฉพาะบัญชีที่ใช้งานอยู่และตั้งรหัสผ่านแล้ว",
  listEmpty: "ยังไม่มีลิงก์กู้คืนบัญชี",
  createdAtLabel: "สร้างเมื่อ",
  expiresLabel: "หมดอายุ",
  issueLabel: "ออกรหัสกู้คืน",
  issueConfirmTitle: "ยืนยันออกรหัสกู้คืน",
  issueConfirmDescriptionPrefix: "ออกรหัสกู้คืนให้ ",
  issueConfirmDescriptionSuffix:
    " ใช่หรือไม่? ลิงก์และรหัสจะแสดงเพียงครั้งเดียว และลิงก์เดิมที่ยังใช้งานได้จะถูกยกเลิก",
  issueConfirmActionLabel: "ยืนยันออกรหัสกู้คืน",
  issueWorkingLabel: "กำลังออกรหัสกู้คืน...",
  issueSuccessPrefix: "ออกรหัสกู้คืนให้ ",
  issueSuccessSuffix: " แล้ว",
  issueErrorTitle: "ออกรหัสกู้คืนไม่สำเร็จ",
  revokeLabel: "เพิกถอนลิงก์",
  revokeConfirmTitle: "ยืนยันเพิกถอนลิงก์กู้คืน",
  revokeConfirmDescription: "เพิกถอนลิงก์กู้คืนนี้ใช่หรือไม่? ลิงก์และรหัสเดิมจะใช้ไม่ได้",
  revokeConfirmActionLabel: "ยืนยันเพิกถอนลิงก์",
  revokeWorkingLabel: "กำลังเพิกถอน...",
  revokeSuccessMessage: "เพิกถอนลิงก์กู้คืนแล้ว",
  revokeErrorTitle: "เพิกถอนลิงก์กู้คืนไม่สำเร็จ",
  reissueLabel: "ออกลิงก์กู้คืนใหม่",
  reissueConfirmTitle: "ยืนยันออกลิงก์กู้คืนใหม่",
  reissueConfirmDescription: "ออกลิงก์และรหัสใหม่แทนลิงก์นี้ใช่หรือไม่? ลิงก์เดิมจะถูกเพิกถอนและได้ลิงก์/รหัสใหม่",
  reissueConfirmActionLabel: "ยืนยันออกลิงก์กู้คืนใหม่",
  reissueWorkingLabel: "กำลังออกลิงก์ใหม่...",
  reissueSuccessMessage: "ออกลิงก์กู้คืนใหม่แล้ว",
  reissueErrorTitle: "ออกลิงก์กู้คืนใหม่ไม่สำเร็จ",
} as const;

export const ISSUED_RECOVERY_CONTENT = {
  title: "ลิงก์กู้คืนถูกออกแล้ว",
  onceNote: "ลิงก์และรหัสกู้คืนจะแสดงเพียงครั้งเดียวในหน้านี้ ไม่สามารถดูซ้ำได้",
  usernamePrefix: "ผู้ใช้: ",
  linkLabel: "ลิงก์กู้คืน",
  codeLabel: "รหัสกู้คืน",
  expiresLabel: "หมดอายุ",
  dismissLabel: "ซ่อนข้อมูลลิงก์กู้คืน",
} as const;
