import { AUTH_POLICY } from "@/domain/constants/auth";

export const CHANGE_PASSWORD_CONTENT = {
  title: "เปลี่ยนรหัสผ่าน",
  description:
    "เปลี่ยนรหัสผ่านที่ใช้เข้าสู่ระบบ เมื่อเปลี่ยนสำเร็จ อุปกรณ์อื่นทั้งหมดจะถูกออกจากระบบ และอุปกรณ์นี้ยังใช้งานต่อได้",
  currentPassphraseLabel: "รหัสผ่านปัจจุบัน",
  currentPassphrasePlaceholder: "กรอกรหัสผ่านปัจจุบัน",
  newPassphraseLabel: "รหัสผ่านใหม่",
  newPassphrasePlaceholder: "ตั้งรหัสผ่านใหม่",
  confirmPassphraseLabel: "ยืนยันรหัสผ่านใหม่",
  confirmPassphrasePlaceholder: "กรอกรหัสผ่านใหม่อีกครั้ง",
  submitLabel: "บันทึกรหัสผ่านใหม่",
  submitPendingLabel: "กำลังบันทึกรหัสผ่าน...",
  note: "ระบบจะออกจากระบบอุปกรณ์อื่นทั้งหมดโดยอัตโนมัติ และคงเซสชันของอุปกรณ์นี้ไว้",
  success: "เปลี่ยนรหัสผ่านแล้ว อุปกรณ์อื่นถูกออกจากระบบ และอุปกรณ์นี้ยังใช้งานต่อได้",
  errorTitle: "เปลี่ยนรหัสผ่านไม่สำเร็จ",
  validation: {
    currentRequired: "กรุณากรอกรหัสผ่านปัจจุบัน",
    currentNonAscii: "รหัสผ่านปัจจุบันต้องใช้ภาษาอังกฤษเท่านั้น (A–Z, a–z, 0–9 และสัญลักษณ์)",
    currentTooShort: `รหัสผ่านปัจจุบันต้องยาวอย่างน้อย ${AUTH_POLICY.passphraseMinLength} ตัวอักษร`,
    currentTooLong: `รหัสผ่านปัจจุบันต้องยาวไม่เกิน ${AUTH_POLICY.passphraseMaxLength} ตัวอักษร`,
    confirmRequired: "กรุณายืนยันรหัสผ่านใหม่",
  },
  errors: {
    currentPassphraseIncorrect: "รหัสผ่านปัจจุบันไม่ถูกต้อง",
    sessionExpired: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง",
  },
} as const;
