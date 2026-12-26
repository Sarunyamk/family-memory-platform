import type { MemoryListStatusFilter, MemoryListItemView } from "../types";

export const MEMORY_LIST_PAGE_SIZE = 12;

export const MEMORY_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: MemoryListStatusFilter;
  label: string;
}> = [
  { value: "all", label: "ทั้งหมด" },
  { value: "published", label: "เผยแพร่" },
  { value: "archived", label: "เก็บถาวร" },
];

const MEMORY_CATEGORY_LABELS: Record<MemoryListItemView["category"], string> = {
  family_activities: "กิจกรรมครอบครัว",
  travel: "ไปเที่ยว",
  special_occasions: "วันสำคัญ",
  daily_life: "ชีวิตประจำวัน",
  other: "อื่น ๆ",
};

const MEMORY_THEME_LABELS: Record<MemoryListItemView["theme"], string> = {
  photo_book: "สมุดภาพ",
  polaroid: "โพลารอยด์",
  simple: "เรียบง่าย",
};

const MEMORY_FORMAT_LABELS: Record<MemoryListItemView["format"], string> = {
  album: "อัลบั้ม",
  scene: "ภาพเป็นฉาก",
};

export function resolveMemoryCategoryLabel(category: MemoryListItemView["category"]): string {
  return MEMORY_CATEGORY_LABELS[category];
}

export function resolveMemoryThemeLabel(theme: MemoryListItemView["theme"]): string {
  return MEMORY_THEME_LABELS[theme];
}

export function resolveMemoryFormatLabel(format: MemoryListItemView["format"]): string {
  return MEMORY_FORMAT_LABELS[format];
}

export function resolveMemoryAudienceLabel(audience: MemoryListItemView["audience"]): string {
  return audience === "family" ? "ทั้งครอบครัว" : "เฉพาะกลุ่ม";
}

export const MEMORIES_CONTENT = {
  eyebrow: "ความทรงจำของครอบครัว",
  title: "ความทรงจำ",
  description:
    "รวมเรื่องเล่า รูปภาพ และวิดีโอของครอบครัวที่เผยแพร่แล้วหรือเก็บถาวรไว้ กดถูกใจรายการที่เผยแพร่ได้ตามสิทธิ์ของคุณ",
  loading: "กำลังโหลดความทรงจำ...",
  resultCountPrefix: "พบ",
  resultCountSuffix: "รายการ",
  loadMore: "โหลดความทรงจำเพิ่มเติม",
  loadingMore: "กำลังโหลดเพิ่มเติม...",
  loadMoreErrorPrefix: "โหลดเพิ่มเติมไม่สำเร็จ: ",
  retry: "ลองใหม่อีกครั้ง",
  errorTitle: "โหลดความทรงจำไม่สำเร็จ",
  emptyAllTitle: "ยังไม่มีความทรงจำที่เผยแพร่",
  emptyAllDescription: "เมื่อมีการเผยแพร่ความทรงจำของครอบครัว รายการจะแสดงที่นี่ตามสิทธิ์ผู้ชม",
  emptyPublishedTitle: "ยังไม่มีความทรงจำที่เผยแพร่",
  emptyPublishedDescription: "รายการที่เผยแพร่แล้วจะแสดงที่นี่",
  emptyArchivedTitle: "ไม่มีความทรงจำที่เก็บถาวร",
  emptyArchivedDescription: "รายการที่เผยแพร่และเก็บเข้าคลังจะแสดงที่นี่แบบอ่านอย่างเดียว",
  archivedBadge: "เก็บถาวร",
  coverAltPrefix: "ภาพปกความทรงจำ",
  coverPlaceholder: "ความทรงจำ",
  dateUnknown: "ไม่ทราบวันที่",
  sceneUnit: "ฉาก",
  tagPrefix: "แท็ก",
  tagSuffix: "คน",
  likeAction: "ถูกใจ",
  likeActionSelected: "ถูกใจแล้ว",
  likeSaving: "กำลังบันทึก...",
  likeErrorPrefix: "ดำเนินการถูกใจไม่สำเร็จ: ",
  archivedLikeReadOnly: "อ่านอย่างเดียว",
  favoriteSummaryPrefix: "ถูกใจ",
  favoriteSummarySuffix: "ครั้ง",
  backToMemories: "← กลับรายการความทรงจำ",
  detailLinkLabel: "ดูรายละเอียด",
  detailEyebrow: "รายละเอียดความทรงจำ",
  detailUntitled: "ความทรงจำที่ยังไม่มีชื่อ",
  detailDraftTitle: "ฉบับร่าง",
  detailPublishedTitle: "เผยแพร่แล้ว",
  detailScenesTitle: "ฉากในความทรงจำ",
  detailScenesEmptyTitle: "ยังไม่มีฉาก",
  detailScenesEmptyDescription: "เพิ่มรูปภาพหรือวิดีโอเป็นฉากเพื่อเตรียมเผยแพร่ความทรงจำนี้",
  detailSceneUnavailable: "สื่อนี้ยังไม่พร้อมหรือถูกซ่อนอยู่",
  detailSceneAltPrefix: "ภาพในความทรงจำ",
  detailSceneVideoAltPrefix: "วิดีโอในความทรงจำ",
  detailScenePositionPrefix: "ฉากที่",
  detailTagsTitle: "สมาชิกที่ถูกแท็ก",
  detailTagsEmpty: "ยังไม่ได้แท็กสมาชิก",
  detailLikesTitle: "ถูกใจความทรงจำนี้",
  detailLikesEmpty: "ยังไม่มีใครถูกใจ",
  detailLikesReadOnly: "อ่านอย่างเดียว",
  detailLikesNamesTitle: "รายชื่อผู้ถูกใจ",
  detailLikesErrorPrefix: "ดำเนินการถูกใจไม่สำเร็จ: ",
  detailDraftNote: "รายการนี้เป็นฉบับร่าง ผู้ชมทั่วไปยังไม่เห็นจนกว่าจะเผยแพร่",
  detailNoDescription: "ยังไม่มีคำอธิบาย",
} as const;
