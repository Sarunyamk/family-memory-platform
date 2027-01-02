import { AUTH_POLICY } from "@/domain/constants/auth";
import type {
  CapabilityName,
  CapabilityScopeName,
  OverrideEffectName,
} from "@/domain/constants/capabilities";
import { FAMILY_ROLE_LABELS_TH } from "@/domain/constants/family-roles";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export const ACCESS_OVERRIDE_PAGE_SIZE = 20;

export const CAPABILITY_LABELS: Record<CapabilityName, string> = {
  "graph.manage": "จัดการสมาชิกและความสัมพันธ์",
  "tree.root.manage": "จัดการจุดเริ่มต้นผัง",
  "group.manage": "จัดการกลุ่ม",
  "board.manage_all": "จัดการบอร์ดทั้งหมด",
  "quota.manage": "จัดการโควตาจำนวน",
  "export.family": "ส่งออกข้อมูลครอบครัว",
  "audit.read": "อ่านประวัติการใช้งาน",
};

export const CAPABILITY_DESCRIPTIONS: Record<CapabilityName, string> = {
  "graph.manage": "สร้าง/แก้/ลบ Member และความสัมพันธ์ในผัง (ไม่รวมแก้โปรไฟล์หรือกู้คืน)",
  "tree.root.manage": "ตั้ง/เปลี่ยนจุดเริ่มต้นผังครอบครัวหรือผังกลุ่ม",
  "group.manage": "สร้าง/แก้/ลบกลุ่ม จัดการสมาชิกและ role ภายในกลุ่ม",
  "board.manage_all": "จัดการทุกบอร์ดในครอบครัวโดยไม่ต้องเป็นผู้สร้าง",
  "quota.manage": "ปรับเพดานจำนวนและพิจารณาคำขอโควตา (ไม่รวมพื้นที่จัดเก็บ)",
  "export.family": "เริ่มการส่งออกข้อมูลครอบครัวตามสิทธิ์",
  "audit.read": "ดู audit log ของครอบครัว (redacted)",
};

export const CAPABILITY_SCOPE_LABELS: Record<CapabilityScopeName, string> = {
  family: "ครอบครัว",
  group: "กลุ่ม",
};

export const OVERRIDE_EFFECT_LABELS: Record<OverrideEffectName, string> = {
  allow: "อนุญาต (allow)",
  deny: "ปฏิเสธ (deny)",
};

export const OVERRIDE_EFFECT_SHORT_LABELS: Record<
  OverrideEffectName,
  { label: string; tone: BadgeTone }
> = {
  allow: { label: "อนุญาต", tone: "success" },
  deny: { label: "ปฏิเสธ", tone: "danger" },
};

export const CREATION_GRANT_STATUS_META: Record<
  "unused" | "used" | "revoked",
  { label: string; tone: BadgeTone }
> = {
  unused: { label: "ยังไม่ใช้", tone: "primary" },
  used: { label: "ใช้แล้ว", tone: "success" },
  revoked: { label: "เพิกถอนแล้ว", tone: "neutral" },
};

export const ACCESS_CONTENT = {
  eyebrow: "สิทธิ์และบทบาท",
  title: "จัดการสิทธิ์และบทบาท",
  description: "จัดการ role ครอบครัวและ capability override รายบุคคล",
  backToAccountLabel: "กลับไปหน้าบัญชี",
  noAccessTitle: "ไม่มีสิทธิ์จัดการสิทธิ์และบทบาท",
  noAccessDescription: "เฉพาะเจ้าของครอบครัวหรือผู้ดูแลระบบแพลตฟอร์มจึงจะจัดการ role และ override ได้",
  rolesTitle: "role ในครอบครัว",
  rolesDescription: "กำหนด role ผู้แก้ไขหรือผู้ชมให้สมาชิกในครอบครัว",
  ownerRoleNote: "เจ้าของครอบครัวมีสิทธิ์เต็มและไม่สามารถเปลี่ยน role ผ่านฟอร์มนี้ได้",
  ownerLastNote: "ต้องมีเจ้าของครอบครัวอย่างน้อยหนึ่งคน จึงถอดเจ้าของครอบครัวคนสุดท้ายไม่ได้",
  promoteOwnerLabel: "แต่งตั้งเป็นเจ้าของครอบครัว",
  promoteOwnerConfirmTitle: "ยืนยันแต่งตั้งเจ้าของครอบครัว",
  promoteOwnerConfirmDescriptionPrefix: "แต่งตั้ง ",
  promoteOwnerConfirmDescriptionSuffix: " เป็นเจ้าของครอบครัวใช่หรือไม่? เจ้าของครอบครัวมีสิทธิ์เต็มในครอบครัวนี้",
  promoteOwnerConfirmActionLabel: "ยืนยันแต่งตั้งเจ้าของครอบครัว",
  promoteOwnerDismissLabel: "ไม่แต่งตั้ง",
  promoteOwnerWorkingLabel: "กำลังแต่งตั้งเจ้าของครอบครัว...",
  promoteOwnerSuccessPrefix: "แต่งตั้ง ",
  promoteOwnerSuccessSuffix: " เป็นเจ้าของครอบครัวแล้ว",
  promoteOwnerErrorTitle: "แต่งตั้งเจ้าของครอบครัวไม่สำเร็จ",
  demoteOwnerLabel: "ถอด role เจ้าของครอบครัว",
  demoteOwnerConfirmTitle: "ยืนยันถอดเจ้าของครอบครัว",
  demoteOwnerConfirmDescriptionPrefix: "ถอด role เจ้าของครอบครัวของ ",
  demoteOwnerConfirmDescriptionSuffix: " ใช่หรือไม่? ผู้ใช้จะยังเป็นสมาชิกครอบครัวตาม role อื่น",
  demoteOwnerConfirmActionLabel: "ยืนยันถอดเจ้าของครอบครัว",
  demoteOwnerDismissLabel: "ไม่ถอด",
  demoteOwnerWorkingLabel: "กำลังถอดเจ้าของครอบครัว...",
  demoteOwnerSuccessPrefix: "ถอด role เจ้าของครอบครัวของ ",
  demoteOwnerSuccessSuffix: " แล้ว",
  demoteOwnerErrorTitle: "ถอดเจ้าของครอบครัวไม่สำเร็จ",
  memberRoleLabel: "role ในครอบครัว",
  memberStatusActive: "ใช้งานอยู่",
  memberStatusInactive: "ไม่ใช้งาน",
  memberRoleSaveLabel: "บันทึก role",
  memberRoleSavingLabel: "กำลังบันทึก role...",
  memberRoleSuccessPrefix: "บันทึก role ของ ",
  memberRoleSuccessSuffix: " แล้ว",
  memberRoleErrorTitle: "บันทึก role ไม่สำเร็จ",
  roleEditorLabel: FAMILY_ROLE_LABELS_TH.family_editor,
  roleViewerLabel: FAMILY_ROLE_LABELS_TH.family_viewer,
  roleOwnerLabel: FAMILY_ROLE_LABELS_TH.family_owner,
  overrideFormTitle: "สร้างหรือแก้ไข capability override",
  overrideFormDescription:
    "Override มีผลเฉพาะ capability ที่เลือก ไม่เปลี่ยน role และไม่ตัดสิทธิ์พื้นฐานของสมาชิก",
  overrideTargetLabel: "สมาชิกเป้าหมาย",
  overrideTargetPlaceholder: "เลือกสมาชิก",
  overrideTargetPrompt: "เลือกสมาชิกเพื่อตั้งหรือแก้ไข capability override",
  overrideOwnerHiddenNote:
    "ไม่แสดงเจ้าของครอบครัวในรายการเป้าหมาย เพราะเฉพาะผู้ดูแลระบบแพลตฟอร์มจึงจัดการ override ของเจ้าของครอบครัวได้",
  overrideNoTargetsNote: "ไม่มีสมาชิกที่สามารถตั้ง override ได้",
  overrideCapabilityLabel: "Capability",
  overrideScopeLabel: "ขอบเขต",
  overrideGroupLabel: "กลุ่ม",
  overrideGroupPlaceholder: "เลือกกลุ่ม",
  overrideNoGroupNote: "สมาชิกคนนี้ยังไม่ได้อยู่ในกลุ่มใด จึงตั้ง override ระดับกลุ่มไม่ได้",
  overrideEffectLabel: "ผลของ override",
  overrideEffectNote:
    "deny ชนะ role preset และ allow อื่นสำหรับ capability เดียวกัน; override ไม่ตัดสิทธิ์พื้นฐานสมาชิก",
  overrideReasonLabel: "เหตุผล (ไม่บังคับ)",
  overrideReasonPlaceholder: "ระบุเหตุผลของ override",
  overrideReasonHint: "ไม่บังคับ สูงสุด 300 ตัวอักษร",
  overrideSubmitLabel: "บันทึก override",
  overrideSubmittingLabel: "กำลังบันทึก override...",
  overrideSuccessMessage: "บันทึก override แล้ว",
  overrideErrorTitle: "บันทึก override ไม่สำเร็จ",
  overrideValidation: {
    targetRequired: "กรุณาเลือกสมาชิกเป้าหมาย",
    groupRequired: "กรุณาเลือกกลุ่ม",
    reasonTooLong: "เหตุผลต้องไม่เกิน 300 ตัวอักษร",
  },
  overrideListTitle: "capability override ในครอบครัว",
  overrideListDescription: "รายการ override ที่มีผลกับสมาชิกในครอบครัวนี้",
  overrideListEmptyTitle: "ยังไม่มี capability override",
  overrideListEmptyDescription: "สร้าง override ด้านบนเมื่อต้องการเพิ่มหรือตัด capability รายบุคคล",
  overrideTargetPrefix: "สมาชิก: ",
  overrideCapabilityPrefix: "Capability: ",
  overrideScopePrefix: "ขอบเขต: ",
  overrideGroupPrefix: "กลุ่ม: ",
  overrideEffectPrefix: "ผล: ",
  overrideReasonPrefix: "เหตุผล: ",
  overrideUpdatedByPrefix: "แก้ไขล่าสุดโดย: ",
  overrideDeleteLabel: "ลบ override",
  overrideDeleteConfirmTitle: "ยืนยันลบ override",
  overrideDeleteConfirmDescription:
    "ลบ capability override นี้ใช่หรือไม่? สิทธิ์ของสมาชิกจะกลับไปใช้ role preset และ override อื่นตามเดิม",
  overrideDeleteConfirmActionLabel: "ยืนยันลบ override",
  overrideDeleteDismissLabel: "ไม่ยกเลิก",
  overrideDeleteWorkingLabel: "กำลังลบ override...",
  overrideDeleteSuccessMessage: "ลบ override แล้ว",
  overrideDeleteErrorTitle: "ลบ override ไม่สำเร็จ",
  conflictTitle: "ข้อมูลถูกแก้ไขจากที่อื่น",
  conflictDescription: "กรุณาโหลดข้อมูลล่าสุดก่อนลองอีกครั้ง",
  conflictReloadLabel: "โหลดข้อมูลล่าสุด",
  loadMoreLabel: "โหลดเพิ่มเติม",
  loadingMoreLabel: "กำลังโหลดเพิ่มเติม...",
  loadMoreErrorPrefix: "โหลดเพิ่มเติมไม่สำเร็จ: ",
  retryLoadMoreLabel: "ลองโหลดเพิ่มเติมอีกครั้ง",
  creationGrantSectionTitle: "สิทธิ์สร้างครอบครัวเพิ่ม",
  creationGrantSectionDescription:
    "ออกสิทธิ์ให้ผู้ใช้ที่มีบัญชีอยู่แล้วเพื่อสร้างครอบครัวเพิ่มได้หนึ่งครั้ง สิทธิ์ไม่หมดอายุเองจนกว่าจะถูกใช้หรือเพิกถอน",
  creationGrantUsernameLabel: "ชื่อผู้ใช้ (username)",
  creationGrantUsernamePlaceholder: "กรอก username ของผู้ใช้",
  creationGrantUsernameHint: "ต้องเป็นผู้ใช้ที่มีบัญชีอยู่แล้วและตรงตัวอักษร",
  creationGrantIssueLabel: "ออกสิทธิ์สร้างครอบครัว",
  creationGrantIssuePendingLabel: "กำลังออกสิทธิ์...",
  creationGrantIssueSuccessPrefix: "ออกสิทธิ์ให้ ",
  creationGrantIssueSuccessSuffix: " แล้ว",
  creationGrantIssueErrorTitle: "ออกสิทธิ์สร้างครอบครัวไม่สำเร็จ",
  creationGrantValidation: {
    usernameRequired: "กรุณากรอกชื่อผู้ใช้",
    usernameInvalid: `ชื่อผู้ใช้ต้องเป็น ${AUTH_POLICY.usernameMinLength}–${AUTH_POLICY.usernameMaxLength} ตัวอักษร ใช้ a-z A-Z 0-9 _ .`,
  },
  creationGrantListTitle: "สิทธิ์ที่ออกจากครอบครัวนี้",
  creationGrantListDescription: "รายการสิทธิ์สร้างครอบครัวเพิ่มที่ออกโดยครอบครัวนี้",
  creationGrantListEmptyTitle: "ยังไม่มีสิทธิ์สร้างครอบครัว",
  creationGrantListEmptyDescription: "ออกสิทธิ์ด้านบนเพื่อให้ผู้ใช้สร้างครอบครัวเพิ่มได้หนึ่งครั้ง",
  creationGrantRecipientPrefix: "ผู้รับ: ",
  creationGrantCreatedPrefix: "ออกเมื่อ: ",
  creationGrantRevokeLabel: "เพิกถอนสิทธิ์",
  creationGrantRevokeConfirmTitle: "ยืนยันเพิกถอนสิทธิ์สร้างครอบครัว",
  creationGrantRevokeConfirmDescriptionPrefix: "เพิกถอนสิทธิ์สร้างครอบครัวของ ",
  creationGrantRevokeConfirmDescriptionSuffix: " ใช่หรือไม่? ผู้ใช้จะไม่สามารถใช้สิทธิ์นี้สร้างครอบครัวเพิ่มได้",
  creationGrantRevokeConfirmActionLabel: "ยืนยันเพิกถอนสิทธิ์",
  creationGrantRevokeDismissLabel: "ไม่เพิกถอน",
  creationGrantRevokeWorkingLabel: "กำลังเพิกถอนสิทธิ์...",
  creationGrantRevokeSuccessPrefix: "เพิกถอนสิทธิ์ของ ",
  creationGrantRevokeSuccessSuffix: " แล้ว",
  creationGrantRevokeErrorTitle: "เพิกถอนสิทธิ์ไม่สำเร็จ",
} as const;
