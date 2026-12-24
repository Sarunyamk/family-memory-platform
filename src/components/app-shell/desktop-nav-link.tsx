import Link from "next/link";
import type { AppNavItem } from "@/lib/constants/navigation";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { NavIcon } from "./nav-icon";

export type DesktopNavLinkProps = {
  item: AppNavItem;
  active: boolean;
};

export function DesktopNavLink({ item, active }: DesktopNavLinkProps) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={joinClassNames(
        "relative flex min-h-12 items-center gap-3 rounded-md px-3 text-label transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        active
          ? "bg-primary-soft font-semibold text-primary"
          : "font-medium text-foreground hover:bg-gold-pale/60",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-2 left-0 w-1 rounded-pill bg-primary"
        />
      ) : null}
      <NavIcon id={item.id} />
      <span>{item.label}</span>
    </Link>
  );
}
