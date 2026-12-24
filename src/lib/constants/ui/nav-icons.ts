import type { MainNavId } from "@/lib/constants/navigation";

export const NAV_ICON_PATHS: Record<MainNavId, string> = {
  home: "M3.5 10.5 12 3.5l8.5 7M5.5 9.5V20h13V9.5M9.5 20v-6h5v6",
  tree: "M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M18 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4M12 7v3M12 12v3M8 12h8M10.5 14 8 16.5M13.5 14l2.5 2.5",
  boards:
    "M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5ZM8 9h8M8 13h5M8 16h3",
  stories:
    "M4 5.5c3-1 5.5-.5 8 1.5v12c-2.5-2-5-2.5-8-1.5zM20 5.5c-3-1-5.5-.5-8 1.5v12c2.5-2 5-2.5 8-1.5z",
  more: "M5 12h.08M12 12h.08M19 12h.08",
};
