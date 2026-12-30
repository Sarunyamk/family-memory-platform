export const BOARD_OBJECT_TYPES = ["image", "text", "sticky", "member_tag", "sticker"] as const;
export type BoardObjectType = (typeof BOARD_OBJECT_TYPES)[number];

export const BOARD_REACTION_VALUES = ["like", "dislike"] as const;
export type BoardReactionValue = (typeof BOARD_REACTION_VALUES)[number];

/**
 * Built-in free sticker ids. The v1 catalog is intentionally square so the
 * API can enforce aspect-ratio preservation without final artwork; original
 * SVG/UI artwork and licensing review land with IT-013C/D.
 */
export const BOARD_STICKER_ASSET_IDS = [
  "heart",
  "star",
  "sparkle",
  "flower",
  "smile",
  "home",
  "gift",
  "cake",
  "camera",
  "balloon",
] as const;
export type BoardStickerAssetId = (typeof BOARD_STICKER_ASSET_IDS)[number];

export const BOARD_STICKER_ASPECT_RATIOS: Record<BoardStickerAssetId, number> = {
  heart: 1,
  star: 1,
  sparkle: 1,
  flower: 1,
  smile: 1,
  home: 1,
  gift: 1,
  cake: 1,
  camera: 1,
  balloon: 1,
};

/**
 * Provisional IT-013B limits/assumptions (OPEN-08). Object transforms use
 * sheet-relative shared units; rotation is degrees around the object center.
 */
export const BOARD_OBJECT_LIMITS = {
  coordinateMin: -100_000,
  coordinateMax: 100_000,
  minSize: 16,
  maxSize: 4096,
  rotationMin: -360,
  rotationMax: 360,
  layerMin: -1_000_000_000,
  layerMax: 1_000_000_000,
  layerSafeMin: -2_000_000_000,
  layerSafeMax: 2_000_000_000,
  textMaxLength: 2000,
  fontSizeMin: 8,
  fontSizeMax: 256,
  cropMinSize: 0.01,
  cropEpsilon: 1e-6,
  aspectRatioTolerance: 0.01,
} as const;

export const BOARD_OBJECT_AUDIT_ACTIONS = {
  create: "board_object_create",
  update: "board_object_update",
  delete: "board_object_delete",
  restore: "board_object_restore",
  layer: "board_object_layer",
  replaceMedia: "board_object_replace_media",
  reactionSet: "board_object_reaction_set",
  reactionClear: "board_object_reaction_clear",
} as const;

/**
 * IT-013D editor defaults and color palettes. Kept in domain so client forms
 * can initialize valid API payloads without inline color literals in TSX/TS.
 */
export const BOARD_OBJECT_DEFAULTS = {
  text: {
    width: 380,
    height: 130,
    text: "ข้อความใหม่",
    color: "#fff7e8",
    fontSize: 32,
  },
  sticky: {
    width: 260,
    height: 180,
    text: "โน้ตความทรงจำ",
    backgroundColor: "#f2c14e",
    textColor: "#223a30",
    fontSize: 28,
  },
  memberTag: {
    width: 240,
    height: 72,
  },
  sticker: {
    width: 120,
    height: 120,
    stickerAssetId: "heart",
  },
} as const;

export const BOARD_TEXT_COLOR_PALETTE = [
  { value: "#fff7e8", label: "ครีม" },
  { value: "#223a30", label: "เขียวเข้ม" },
  { value: "#775a20", label: "ทองเข้ม" },
  { value: "#9e342b", label: "อิฐแดง" },
  { value: "#ffffff", label: "ขาว" },
] as const;

export const BOARD_STICKY_BACKGROUND_PALETTE = [
  { value: "#f2c14e", label: "เหลืองโน้ต" },
  { value: "#fff2dc", label: "ครีมอ่อน" },
  { value: "#f5dfdb", label: "ชมพูอ่อน" },
  { value: "#ddebe0", label: "เขียวอ่อน" },
  { value: "#e5ede5", label: "เขียวกระดาษ" },
] as const;

export const BOARD_STICKY_TEXT_PALETTE = [
  { value: "#223a30", label: "เขียวเข้ม" },
  { value: "#5c4220", label: "น้ำตาลเข้ม" },
  { value: "#9e342b", label: "อิฐแดง" },
  { value: "#ffffff", label: "ขาว" },
] as const;
