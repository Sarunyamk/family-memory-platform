import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import type { MainNavId } from "@/lib/constants/navigation";
import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";
import type { ViewerContext, ViewerFamilyContext } from "@/server/families/viewer-context";
import { buildFamilyNavItems, buildHomeOnlyNavItems } from "../utils/build-family-nav-items";

export type FamilyAppShellProps = {
  activeNav: MainNavId | null;
  viewer: ViewerContext;
  family?: ViewerFamilyContext;
  children: ReactNode;
};

export function FamilyAppShell({ activeNav, viewer, family, children }: FamilyAppShellProps) {
  const navItems = family ? buildFamilyNavItems(family.id) : buildHomeOnlyNavItems();
  const roleLabel =
    family && family.roles.length > 0
      ? family.roles.map(resolveFamilyRoleLabel).join(" · ")
      : undefined;
  const accountLabel = viewer.user.username ?? "บัญชีของฉัน";
  const baseFamilyOptions = viewer.families.map((item) => ({ id: item.id, name: item.name }));
  const familyOptions =
    family && !baseFamilyOptions.some((item) => item.id === family.id)
      ? [{ id: family.id, name: family.name }, ...baseFamilyOptions]
      : baseFamilyOptions;

  return (
    <AppShell
      activeNav={activeNav}
      navItems={navItems}
      familyName={family?.name}
      familyRoleLabel={roleLabel}
      familyOptions={familyOptions}
      currentFamilyId={family?.id}
      accountLabel={accountLabel}
      accountHref="/account"
    >
      {children}
    </AppShell>
  );
}
