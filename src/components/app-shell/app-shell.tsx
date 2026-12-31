import type { ReactNode } from "react";
import type { AppNavItem, MainNavId } from "@/lib/constants/navigation";
import { BottomNav } from "./bottom-nav";
import { DesktopRail } from "./desktop-rail";
import type { FamilySwitcherOption } from "./family-switcher";
import { Header } from "./header";
import { SkipLink } from "./skip-link";

export type AppShellProps = {
  activeNav: MainNavId | null;
  navItems: readonly AppNavItem[];
  children: ReactNode;
  familyName?: string;
  familyRoleLabel?: string;
  familyOptions?: readonly FamilySwitcherOption[];
  currentFamilyId?: string;
  accountLabel?: string;
  accountHref?: string;
};

/**
 * Responsive application frame composed from Header, DesktopRail, BottomNav,
 * and SkipLink. All navigation stays real links; active state uses
 * aria-current plus background/weight/indicator, not color alone.
 */
export function AppShell({
  activeNav,
  navItems,
  children,
  familyName,
  familyRoleLabel,
  familyOptions = [],
  currentFamilyId,
  accountLabel = "บัญชีของฉัน",
  accountHref = "/account",
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-background text-foreground md:pl-64">
      <SkipLink />
      <Header
        familyName={familyName}
        familyRoleLabel={familyRoleLabel}
        familyOptions={familyOptions}
        currentFamilyId={currentFamilyId}
        accountLabel={accountLabel}
        accountHref={accountHref}
      />
      <DesktopRail
        activeNav={activeNav}
        navItems={navItems}
        familyName={familyName}
        familyRoleLabel={familyRoleLabel}
        familyOptions={familyOptions}
        currentFamilyId={currentFamilyId}
        accountLabel={accountLabel}
        accountHref={accountHref}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1120px] px-4 pb-28 pt-5 focus:outline-none sm:px-6 md:px-8 md:pb-10 md:pt-8"
      >
        {children}
      </main>
      <BottomNav activeNav={activeNav} navItems={navItems} />
    </div>
  );
}
