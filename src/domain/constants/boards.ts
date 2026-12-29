export const BOARD_THEMES = ["memory", "good_day", "travel"] as const;
export type BoardTheme = (typeof BOARD_THEMES)[number];

export const BOARD_STATUSES = ["active", "archived"] as const;
export type BoardStatus = (typeof BOARD_STATUSES)[number];

export const BOARD_DEFAULTS = {
  theme: "memory",
  sheet: { x: 0, y: 0, width: 960, height: 640 },
} as const;

/**
 * Provisional validation bounds for IT-013A (UI/QA may refine later without
 * weakening server checks). Values are stored in shared family canvas units.
 */
export const BOARD_LIMITS = {
  nameMaxLength: 80,
  descriptionMaxLength: 500,
  sheetXMin: -100_000,
  sheetXMax: 100_000,
  sheetYMin: -100_000,
  sheetYMax: 100_000,
  sheetWidthMin: 320,
  sheetWidthMax: 4096,
  sheetHeightMin: 240,
  sheetHeightMax: 4096,
  listDefaultLimit: 20,
  listMaxLimit: 100,
} as const;

export const BOARD_AUDIT_ACTIONS = {
  create: "board_create",
  update: "board_update",
  sheetLayout: "board_sheet_layout",
  archive: "board_archive",
  unarchive: "board_unarchive",
  delete: "board_delete",
} as const;
