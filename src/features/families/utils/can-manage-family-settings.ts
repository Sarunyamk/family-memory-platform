export function canManageFamilySettings(input: {
  roles: readonly string[];
  platformRole: string | null;
}): boolean {
  return input.roles.includes("family_owner") || input.platformRole === "platform_super_admin";
}
