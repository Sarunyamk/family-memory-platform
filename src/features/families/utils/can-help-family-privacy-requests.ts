/** Family Owner/Editor helpers can submit and manage Member-without-User requests. */
export function canHelpFamilyPrivacyRequests(roles: readonly string[]): boolean {
  return roles.includes("family_owner") || roles.includes("family_editor");
}
