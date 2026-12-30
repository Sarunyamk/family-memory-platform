import Link from "next/link";
import type { AppNavItem } from "@/lib/constants/navigation";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { NavActiveIndicator } from "./nav-active-indicator";
import { NavIcon } from "./nav-icon";

export type BottomNavLinkProps = {
  item: AppNavItem;
  active: boolean;
};

export function BottomNavLink({ item, active }: BottomNavLinkProps) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={joinClassNames(
        "relative isolate flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-center text-[11px] leading-tight transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus sm:text-meta",
        active ? "font-semibold text-primary" : "font-medium text-foreground",
      )}
    >
      {active ? (
        <>
          <NavActiveIndicator layoutId="bottom-main-nav-active" className="bg-primary-soft" />
          <span
            aria-hidden="true"
            className="absolute inset-x-4 top-0 h-0.5 rounded-pill bg-primary"
          />
        </>
      ) : null}
      <NavIcon id={item.id} />
      <span>{item.label}</span>
    </Link>
  );
}
