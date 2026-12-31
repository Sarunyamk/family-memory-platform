const SWITCHABLE_FAMILY_SECTIONS = new Set([
  "members",
  "tree",
  "life-books",
  "boards",
  "memories",
  "media",
  "groups",
  "quotas",
  "settings",
  "audit",
  "access",
  "invitations",
]);

/** Picks the same family section when valid; otherwise lands on members list. */
export function resolveFamilySwitchHref(params: {
  pathname: string;
  targetFamilyId: string;
}): string {
  const { pathname, targetFamilyId } = params;
  const match = /^\/families\/[^/]+(?:\/([^/]+))?/.exec(pathname);
  const section = match?.[1] ?? "";
  const nextSection = SWITCHABLE_FAMILY_SECTIONS.has(section) ? section : "members";
  return `/families/${encodeURIComponent(targetFamilyId)}/${nextSection}`;
}
