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

export const PRIVACY_REQUESTS_CONTENT = {
  pageEyebrow: "บัญชีของฉัน",
  pageTitle: "คำขอความเป็นส่วนตัว",
  pageDescription:
    "ยื่นคำขอเกี่ยวกับข้อมูลส่วนตัว ตรวจสอบสถานะ และยกเลิกคำขอที่ยังเปิดอยู่ได้ ระบบจะบันทึกคำขอให้ผู้ดูแลตรวจสอบภายใน 7 วันตามปฏิทิน และจะไม่มีการแจ้งเตือนทางอีเมลอัตโนมัติ",
  backToAccountLabel: "กลับหน้าบัญชีของฉัน",
  createCardTitle: "ยื่นคำขอใหม่",
  createCardDescription:
    "เลือกประเภทคำขอและอธิบายรายละเอียดสั้น ๆ ระบบจะไม่ดำเนินการลบหรือเปิดเผยข้อมูลอัตโนมัติจนกว่าจะมีการตรวจสอบ",
  typeLabel: "ประเภทคำขอ",
  typeHint: "เลือกประเภทที่ตรงกับความต้องการของคุณมากที่สุด",
  summaryLabel: "รายละเอียดเพิ่มเติม (ไม่บังคับ)",
  summaryPlaceholder: "อธิบายสิ่งที่ต้องการให้ชัดเจน โดยไม่ใส่รหัสผ่าน ข้อมูลบัตร หรือข้อมูลอ่อนไหวอื่น ๆ",
  summaryHintPrefix: "เขียนเป็นข้อความสั้น ๆ ไม่เกิน ",
  summaryHintSuffix: " ตัวอักษร",
  summaryTooLongMessage: "รายละเอียดยาวเกินกำหนด กรุณาย่อให้สั้นลง",
  formNotice:
    "เป้าหมายการตอบกลับคือภายใน 7 วันตามปฏิทิน (168 ชั่วโมง) นับจากวันที่ส่งคำขอ และอาจหยุดนับชั่วคราวได้หนึ่งครั้งเมื่อต้องรอข้อมูลเพิ่มเติมจากคุณ",
  createSubmitLabel: "ส่งคำขอความเป็นส่วนตัว",
  createPendingLabel: "กำลังส่งคำขอ...",
  createSuccessMessage: "ส่งคำขอความเป็นส่วนตัวแล้ว คุณสามารถติดตามสถานะได้ในรายการด้านล่าง",
  createErrorTitle: "ส่งคำขอไม่สำเร็จ",
  openDuplicateMessage:
    "มีคำขอประเภทเดียวกันที่ยังเปิดอยู่แล้ว กรุณาติดตามสถานะจากรายการด้านล่างหรือยกเลิกคำขอเดิมก่อนยื่นใหม่",
  listTitle: "คำขอของคุณ",
  listDescription: "แสดงเฉพาะคำขอที่คุณยื่นด้วยบัญชีนี้ เรียงจากล่าสุด",
  listEmptyTitle: "ยังไม่มีคำขอความเป็นส่วนตัว",
  listEmptyDescription: "เมื่อคุณส่งคำขอ ระบบจะแสดงสถานะและผลการพิจารณาไว้ที่นี่",
  summaryFieldLabel: "รายละเอียด",
  targetRefsLabel: "ขอบเขตที่ระบุ",
  outcomeLabel: "ผลการพิจารณา",
  slaTargetLabel: "เป้าหมายตอบกลับภายใน",
  createdLabel: "ยื่นเมื่อ",
  resolvedAtLabel: "ปิดคำขอเมื่อ",
  awaitingRequesterNote: "คำขอนี้กำลังรอข้อมูลหรือการยืนยันตัวตนเพิ่มเติมจากคุณผ่านช่องทางที่ตกลงไว้",
  openWithdrawNote: "คุณสามารถยกเลิกคำขอได้ตราบใดที่คำขอยังเปิดอยู่",
  withdrawButtonLabel: "ยกเลิกคำขอ",
  withdrawConfirmTitle: "ยืนยันยกเลิกคำขอความเป็นส่วนตัว",
  withdrawConfirmDescription:
    "ยกเลิกคำขอนี้ใช่หรือไม่? หลังยกเลิกแล้วจะไม่สามารถเปิดคำขอเดิมอีก แต่คุณสามารถยื่นคำขอใหม่ได้",
  withdrawConfirmActionLabel: "ยืนยันยกเลิกคำขอ",
  withdrawDismissLabel: "ไม่ใช่ ตอนนี้",
  withdrawWorkingLabel: "กำลังยกเลิก...",
  withdrawSuccessMessage: "ยกเลิกคำขอความเป็นส่วนตัวแล้ว",
  withdrawErrorTitle: "ยกเลิกคำขอไม่สำเร็จ",
  conflictTitle: "คำขอถูกเปลี่ยนไปแล้ว",
  conflictDescription: "สถานะหรือข้อมูลคำขอเปลี่ยนจากที่แสดงไว้ กรุณาโหลดข้อมูลล่าสุดก่อนลองอีกครั้ง",
  conflictReloadLabel: "โหลดข้อมูลล่าสุด",
} as const;
