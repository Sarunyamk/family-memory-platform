/** Family Owners with the export.family capability can start Family exports. */
export function canExportFamilyData(family: {
  roles: readonly string[];
  capabilities: readonly string[];
}): boolean {
  return family.roles.includes("family_owner") && family.capabilities.includes("export.family");
}
