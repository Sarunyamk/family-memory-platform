export const MAIN_NAV_IDS = [
  "home",
  "members",
  "tree",
  "lifeBooks",
  "boards",
  "stories",
  "more",
] as const;
export type MainNavId = (typeof MAIN_NAV_IDS)[number];

export type AppNavItem = {
  id: MainNavId;
  label: string;
  href: string;
};
