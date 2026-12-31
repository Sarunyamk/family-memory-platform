export type EditableFamilyRole = "family_editor" | "family_viewer";

/** Maps current membership roles to the single editable family role shown in UI. */
export function resolvePrimaryFamilyRole(roles: readonly string[]): EditableFamilyRole {
  return roles.includes("family_editor") ? "family_editor" : "family_viewer";
}
