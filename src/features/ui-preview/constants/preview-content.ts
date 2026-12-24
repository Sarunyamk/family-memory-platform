import { MAIN_NAV_ITEMS, type AppNavItem, type MainNavId } from "@/lib/constants/navigation";

export const PREVIEW_VIEW_PARAM = "view";
export const PREVIEW_DEFAULT_NAV: MainNavId = "home";

export const PREVIEW_VIEW_BY_NAV_ID: Record<MainNavId, string> = {
  home: "home",
  tree: "tree",
  boards: "boards",
  stories: "stories",
  more: "more",
};

export const PREVIEW_NAV_ITEMS: readonly AppNavItem[] = MAIN_NAV_ITEMS.map((item) => ({
  ...item,
  href: `/preview/ui?${PREVIEW_VIEW_PARAM}=${PREVIEW_VIEW_BY_NAV_ID[item.id]}`,
}));

export const PREVIEW_FAMILY_NAME = "ครอบครัวตัวอย่าง";
export const PREVIEW_FAMILY_ROLE_LABEL = "เจ้าของครอบครัว";
export const PREVIEW_ACCOUNT_LABEL = "บัญชีและการตั้งค่า (ตัวอย่าง)";
export const PREVIEW_ACCOUNT_HREF = `/preview/ui?${PREVIEW_VIEW_PARAM}=more`;

export const PREVIEW_COLOR_SWATCHES = [
  { label: "กระดาษ", className: "border-border bg-background" },
  { label: "การ์ด", className: "border-border bg-surface" },
  { label: "เขียวหลัก", className: "border-primary bg-primary" },
  { label: "เขียวอ่อน", className: "border-border bg-primary-soft" },
  { label: "อิฐ", className: "border-accent bg-accent" },
  { label: "ทอง", className: "border-gold bg-gold" },
  { label: "สำเร็จ", className: "border-success bg-success" },
  { label: "เตือน", className: "border-warning bg-warning" },
  { label: "อันตราย", className: "border-danger bg-danger" },
] as const;
