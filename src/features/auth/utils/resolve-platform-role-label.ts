import { PLATFORM_ROLE_LABELS } from "../constants/account-content";

export function resolvePlatformRoleLabel(role: string | null): string {
  if (role === "platform_super_admin") return PLATFORM_ROLE_LABELS.platform_super_admin;
  return PLATFORM_ROLE_LABELS.member;
}
