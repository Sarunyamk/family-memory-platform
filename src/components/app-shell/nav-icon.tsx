import type { MainNavId } from "@/lib/constants/navigation";
import { NAV_ICON_PATHS } from "@/lib/constants/ui/nav-icons";

export function NavIcon({ id }: { id: MainNavId }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 shrink-0"
    >
      <path d={NAV_ICON_PATHS[id]} />
    </svg>
  );
}
