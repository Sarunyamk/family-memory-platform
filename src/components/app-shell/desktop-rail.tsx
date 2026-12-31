import type { AppNavItem, MainNavId } from "@/lib/constants/navigation";
import { AccountLink } from "./account-link";
import { DesktopBrandLink } from "./desktop-brand-link";
import { DesktopNavLink } from "./desktop-nav-link";
import { FamilyChip } from "./family-chip";
import { FamilySwitcher, type FamilySwitcherOption } from "./family-switcher";

export type DesktopRailProps = {
  activeNav: MainNavId | null;
  navItems: readonly AppNavItem[];
  familyName?: string;
  familyRoleLabel?: string;
  familyOptions?: readonly FamilySwitcherOption[];
  currentFamilyId?: string;
  accountLabel: string;
  accountHref: string;
};

export function DesktopRail({
  activeNav,
  navItems,
  familyName,
  familyRoleLabel,
  familyOptions = [],
  currentFamilyId,
  accountLabel,
  accountHref,
}: DesktopRailProps) {
  return (
    <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-64 md:flex-col md:gap-6 md:border-r md:border-border md:bg-surface/95 md:px-4 md:py-6 md:backdrop-blur">
      <DesktopBrandLink />
      {familyName ? (
        <div className="px-1">
          {familyOptions.length > 1 && currentFamilyId ? (
            <FamilySwitcher
              families={familyOptions}
              currentFamilyId={currentFamilyId}
              currentRoleLabel={familyRoleLabel}
              variant="rail"
            />
          ) : (
            <FamilyChip familyName={familyName} familyRoleLabel={familyRoleLabel} />
          )}
        </div>
      ) : null}
      <nav aria-label="เมนูหลัก (เดสก์ท็อป)" className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => (
          <DesktopNavLink key={item.id} item={item} active={item.id === activeNav} />
        ))}
      </nav>
      <AccountLink href={accountHref} label={accountLabel} />
    </aside>
  );
}
