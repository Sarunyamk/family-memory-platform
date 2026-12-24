import type { AppNavItem } from "@/lib/constants/navigation";
import { FAMILY_NAV_LABELS } from "../constants/family-content";

export function buildFamilyNavItems(familyId: string): readonly AppNavItem[] {
  return [
    { id: "home", label: FAMILY_NAV_LABELS.home, href: "/" },
    { id: "members", label: FAMILY_NAV_LABELS.members, href: `/families/${familyId}/members` },
    { id: "tree", label: FAMILY_NAV_LABELS.tree, href: `/families/${familyId}/tree` },
  ];
}

export function buildHomeOnlyNavItems(): readonly AppNavItem[] {
  return [{ id: "home", label: FAMILY_NAV_LABELS.home, href: "/" }];
}
