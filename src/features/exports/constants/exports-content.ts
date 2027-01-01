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

export const EXPORTS_CONTENT = {
  pageEyebrow: "บัญชีของฉัน",
  pageTitle: "ส่งออกข้อมูลของฉัน",
  pageDescription:
    "สร้างไฟล์ ZIP รวมข้อมูลบัญชี โปรไฟล์ และเนื้อหาที่คุณสร้าง พร้อมไฟล์สื่อฉบับเว็บที่ระบบเก็บไว้ ไฟล์มีอายุ 7 วัน และทุกการดาวน์โหลดจะตรวจสอบสิทธิ์และสถานะปัจจุบันอีกครั้ง",
  backToAccountLabel: "กลับหน้าบัญชีของฉัน",
  createCardTitle: "สร้างไฟล์ส่งออกข้อมูล",
  createCardDescription:
    "รวมข้อมูลบัญชี โปรไฟล์ที่คุณเป็นเจ้าของ ความทรงจำ บอร์ด และไฟล์สื่อที่คุณอัปโหลดเป็นไฟล์ ZIP เดียว ระบบจะเก็บไฟล์ไว้ 7 วัน",
  createButtonLabel: "สร้างไฟล์ส่งออกข้อมูล",
  createPendingLabel: "กำลังสร้างไฟล์...",
  createSuccessMessage: "สร้างไฟล์ส่งออกข้อมูลแล้ว คุณสามารถดาวน์โหลดได้จากรายการด้านล่างภายใน 7 วัน",
  createFailedMessage: "สร้างไฟล์ส่งออกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  createErrorTitle: "สร้างไฟล์ส่งออกไม่สำเร็จ",
  activeNotice: "มีไฟล์ส่งออกที่ยังใช้งานอยู่แล้ว ต้องรอให้ไฟล์นั้นเสร็จหรือหมดอายุก่อนจึงจะสร้างไฟล์ใหม่ได้",
  formNotice:
    "การสร้างไฟล์ต้องยืนยันตัวตนด้วยการเข้าสู่ระบบภายใน 10 นาทีก่อนทำรายการ และมีไฟล์ที่ใช้งานอยู่ได้ครั้งละหนึ่งไฟล์",
  downloadReminder: "ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้ว ระบบไม่สามารถเรียกคืนหรือลบออกจากอุปกรณ์ของคุณได้",
  listTitle: "ไฟล์ส่งออกของคุณ",
  listDescription: "แสดงไฟล์ส่งออกที่สร้างด้วยบัญชีนี้ เรียงจากล่าสุด",
  listEmptyTitle: "ยังไม่มีไฟล์ส่งออก",
  listEmptyDescription: "เมื่อคุณสร้างไฟล์ส่งออก รายการและปุ่มดาวน์โหลดจะแสดงที่นี่",
  kindLabel: "ประเภท",
  formatLabel: "รูปแบบ",
  createdLabel: "สร้างเมื่อ",
  expiresLabel: "หมดอายุเมื่อ",
  fileSizeLabel: "ขนาดไฟล์",
  emptyValue: "—",
  pendingNote: "ไฟล์อยู่ในคิวก่อนเริ่มสร้าง",
  processingNote: "กำลังสร้างไฟล์ส่งออกของคุณ",
  readyNote: "พร้อมดาวน์โหลด ระบบจะตรวจสอบสิทธิ์และสถานะไฟล์ทุกครั้งที่ดาวน์โหลด และไฟล์จะใช้ได้จนถึงวันหมดอายุ",
  failedNote: "สร้างไฟล์ไม่สำเร็จ กรุณาสร้างไฟล์ใหม่อีกครั้ง",
  expiredNote: "ไฟล์นี้หมดอายุแล้ว กรุณาสร้างไฟล์ส่งออกใหม่หากยังต้องการ",
  invalidatedNote: "ไฟล์นี้ถูกยกเลิกเพราะข้อมูลต้นทางเปลี่ยนไประหว่างสร้างกับดาวน์โหลด กรุณาสร้างไฟล์ใหม่",
  downloadButtonLabel: "ดาวน์โหลดไฟล์ ZIP",
  downloadPendingLabel: "กำลังเตรียมไฟล์...",
  downloadSuccessMessage: "เริ่มดาวน์โหลดไฟล์แล้ว",
  downloadErrorTitle: "ดาวน์โหลดไม่สำเร็จ",
  staleTitle: "ไฟล์นี้ไม่พร้อมให้ดาวน์โหลดแล้ว",
  staleDescription:
    "ไฟล์อาจหมดอายุหรือถูกยกเลิกเพราะข้อมูลต้นทางเปลี่ยน กรุณาโหลดข้อมูลล่าสุดแล้วสร้างไฟล์ใหม่หากจำเป็น",
  reloadLatestLabel: "โหลดข้อมูลล่าสุด",
  reauthRequiredMessage: "เซสชันนี้เก่าเกินไปสำหรับการสร้างไฟล์ส่งออก กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่อีกครั้ง",
  alreadyActiveMessage: "มีไฟล์ส่งออกที่ยังใช้งานอยู่ กรุณารอให้เสร็จหรือหมดอายุก่อน",
  loadMoreLabel: "โหลดเพิ่มเติม",
  loadMorePendingLabel: "กำลังโหลดเพิ่มเติม...",
  loadMoreErrorPrefix: "โหลดเพิ่มเติมไม่สำเร็จ: ",
  retryLabel: "ลองอีกครั้ง",
} as const;
