export const MAIN_NAV_IDS = ["home", "tree", "boards", "stories", "more"] as const;
export type MainNavId = (typeof MAIN_NAV_IDS)[number];

export type AppNavItem = {
  id: MainNavId;
  label: string;
  href: string;
};

export function isMainNavId(value: string | undefined): value is MainNavId {
  return value !== undefined && (MAIN_NAV_IDS as readonly string[]).includes(value);
}

export const MAIN_NAV_ITEMS: readonly AppNavItem[] = [
  { id: "home", label: "หน้าหลัก", href: "/" },
  { id: "tree", label: "ตระกูล", href: "/tree" },
  { id: "boards", label: "บอร์ด", href: "/boards" },
  { id: "stories", label: "เรื่องเล่า", href: "/stories" },
  { id: "more", label: "เพิ่มเติม", href: "/more" },
];
