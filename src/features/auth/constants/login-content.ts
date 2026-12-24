import { AUTH_POLICY } from "@/domain/constants/auth";

export const LOGIN_CONTENT = {
  title: "เข้าสู่ระบบ",
  description: "เข้าสู่พื้นที่ความทรงจำของครอบครัวด้วยชื่อเข้าใช้และรหัสผ่าน",
  topActionLabel: "กลับหน้าหลัก",
  cardTitle: "เข้าสู่ระบบด้วยชื่อเข้าใช้",
  cardDescription: "ใช้อุปกรณ์ส่วนตัวเพื่อความปลอดภัย ระบบจะไม่บอกว่าชื่อเข้าใช้มีอยู่หรือไม่เมื่อเข้าสู่ระบบไม่สำเร็จ",
  usernameLabel: "ชื่อเข้าใช้",
  usernamePlaceholder: "ชื่อเข้าใช้ที่ได้รับ",
  passphraseLabel: "รหัสผ่าน",
  passphrasePlaceholder: "รหัสผ่านของคุณ",
  passphraseHint: `ใช้ภาษาอังกฤษ ${AUTH_POLICY.passphraseMinLength}–${AUTH_POLICY.passphraseMaxLength} ตัวอักษร`,
  rememberDeviceLabel: "จำอุปกรณ์นี้",
  rememberDeviceHint: "ใช้บนอุปกรณ์ส่วนตัวเท่านั้น",
  submitLabel: "เข้าสู่ระบบ",
  submitPendingLabel: "กำลังเข้าสู่ระบบ...",
  recoveryLinkLabel: "ลืมรหัสผ่าน? กู้คืนบัญชี",
  errorTitle: "เข้าสู่ระบบไม่สำเร็จ",
  validation: {
    usernameRequired: "กรุณากรอกชื่อเข้าใช้",
    usernameTooLong: "ชื่อเข้าใช้ยาวเกินกำหนด",
    passphraseRequired: "กรุณากรอกรหัสผ่าน",
    passphraseNonEnglish: "รหัสผ่านต้องใช้ภาษาอังกฤษเท่านั้น (A–Z, a–z, 0–9 และสัญลักษณ์)",
    passphraseTooShort: `รหัสผ่านต้องยาวอย่างน้อย ${AUTH_POLICY.passphraseMinLength} ตัวอักษร`,
    passphraseTooLong: `รหัสผ่านต้องยาวไม่เกิน ${AUTH_POLICY.passphraseMaxLength} ตัวอักษร`,
  },
} as const;
