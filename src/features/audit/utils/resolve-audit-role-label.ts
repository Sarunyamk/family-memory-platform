import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";

const PLATFORM_SUPER_ADMIN_LABEL = "ผู้ดูแลระบบแพลตฟอร์ม";

export function resolveAuditRoleLabel(role: string | null): string | null {
  if (!role) return null;
  if (role === "platform_super_admin") return PLATFORM_SUPER_ADMIN_LABEL;
  return resolveFamilyRoleLabel(role);
}
