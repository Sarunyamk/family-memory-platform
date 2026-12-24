import { FAMILY_ROLE_LABELS_TH, type FamilyRoleName } from "@/domain/constants/family-roles";

export function resolveFamilyRoleLabel(role: string): string {
  if (role in FAMILY_ROLE_LABELS_TH) {
    return FAMILY_ROLE_LABELS_TH[role as FamilyRoleName];
  }
  return role;
}
