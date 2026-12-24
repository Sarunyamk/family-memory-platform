import type { AppNavItem, MainNavId } from "@/lib/constants/navigation";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { getBottomNavGridClass } from "./bottom-nav-grid";
import { BottomNavLink } from "./bottom-nav-link";

export type BottomNavProps = {
  activeNav: MainNavId | null;
  navItems: readonly AppNavItem[];
};

export function BottomNav({ activeNav, navItems }: BottomNavProps) {
  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-card backdrop-blur md:hidden"
    >
      <ul className={joinClassNames("grid", getBottomNavGridClass(navItems.length))}>
        {navItems.map((item) => (
          <li key={item.id}>
            <BottomNavLink item={item} active={item.id === activeNav} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
