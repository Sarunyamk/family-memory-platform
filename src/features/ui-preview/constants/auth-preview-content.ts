export const AUTH_PREVIEW_NAV_LINKS = [
  { href: "/preview/auth/login", label: "เข้าสู่ระบบ" },
  { href: "/preview/auth/login/loading", label: "กำลังเข้าสู่ระบบ" },
  { href: "/preview/auth/login/error", label: "เข้าสู่ระบบไม่สำเร็จ" },
  { href: "/preview/auth/invite", label: "ตรวจสอบคำเชิญ" },
  { href: "/preview/auth/invite/details", label: "รายละเอียดคำเชิญ" },
  { href: "/preview/auth/invite/redeem", label: "รับคำเชิญ" },
  { href: "/preview/auth/invite/invalid", label: "คำเชิญไม่ถูกต้อง" },
  { href: "/preview/auth/recovery", label: "กู้คืนบัญชี" },
  { href: "/preview/auth/recovery/invalid", label: "กู้คืนไม่สำเร็จ" },
] as const;

export const PREVIEW_INVITE_DETAILS = {
  familyName: "ครอบครัวตัวอย่าง",
  memberNickname: "หลานสมหวัง",
  roleLabels: ["สมาชิกครอบครัว (ผู้ชม)"],
} as const;
