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
  tagActionsUntagTitle: "แท็กของคุณในรายการนี้",
  tagActionsUntagHint: "ถ้าคุณเป็นเจ้าของสมาชิกที่ถูกแท็กไว้ เลือกถอดแท็กตัวเองได้",
  tagActionsUntag: "ถอดแท็กตัวเอง",
  tagActionsUntagWorking: "กำลังถอดแท็ก...",
  tagActionsUntagConfirmTitle: "ยืนยันถอดแท็กตัวเอง",
  tagActionsUntagConfirmDescriptionPrefix: "จะถอดชื่อ ",
  tagActionsUntagConfirmDescriptionSuffix:
    " ออกจากแท็กของความทรงจำนี้ และผู้สร้างจะต้องได้รับความยินยอมจากคุณก่อนจะแท็กคุณอีกครั้ง",
  tagActionsUntagConfirm: "ยืนยันถอดแท็ก",
  tagActionsCancel: "ยกเลิก",
  tagActionsUntagSuccess: "ถอดแท็กตัวเองออกจากความทรงจำนี้แล้ว",
  tagActionsConsentTitle: "ความยินยอมในการถูกแท็กอีกครั้ง",
  tagActionsConsentDescription:
    "คุณถอดแท็กตัวเองออกจากความทรงจำนี้แล้ว หากต้องการให้ผู้สร้างแท็กคุณอีกครั้ง กรุณาให้ความยินยอม",
  tagActionsConsentButton: "ยินยอมให้แท็กอีกครั้ง",
  tagActionsConsentWorking: "กำลังบันทึกความยินยอม...",
  tagActionsConsentSuccess: "ให้ความยินยอมแล้ว ผู้สร้างสามารถแท็กคุณอีกครั้งได้",
  tagActionsErrorPrefix: "จัดการแท็กไม่สำเร็จ: ",
  tagActionsRefresh: "โหลดข้อมูลล่าสุด",
  createCta: "สร้างความทรงจำ",
  createEyebrow: "สร้างความทรงจำใหม่",
  createTitle: "สร้างความทรงจำ",
  createDescription: "เริ่มจากร่างความทรงจำใหม่ กรอกข้อมูลเท่าที่ต้องการก่อนได้ แล้วค่อยเพิ่มฉากและเผยแพร่ภายหลัง",
  createBackToList: "← กลับรายการความทรงจำ",
  createTitleLabel: "ชื่อความทรงจำ (ไม่บังคับ)",
  createTitlePlaceholder: "เช่น ทริปเชียงใหม่ของครอบครัว",
  createDescriptionLabel: "คำอธิบาย (ไม่บังคับ)",
  createDescriptionPlaceholder: "เล่าเรื่องราวสั้น ๆ ของความทรงจำนี้",
  createEventDateLabel: "วันที่เหตุการณ์",
  createEventDateUnknown: "ไม่ทราบวันที่",
  createEventDateYear: "ระบุปี พ.ศ.",
  createEventDateMonth: "ระบุเดือนและปี พ.ศ.",
  createEventDateDay: "ระบุวัน เดือน และปี พ.ศ.",
  createYearLabel: "ปี พ.ศ.",
  createMonthLabel: "เดือน (1–12)",
  createDayLabel: "วัน (1–31)",
  createCategoryLabel: "หมวด",
  createThemeLabel: "ธีม",
  createFormatLabel: "รูปแบบ",
  createAudienceLabel: "ผู้ชม",
  createAudienceFamily: "ทั้งครอบครัว",
  createFormatAlbum: "อัลบั้ม",
  createFormatScene: "ภาพเป็นฉาก",
  createThemePhotoBook: "สมุดภาพ",
  createThemePolaroid: "โพลารอยด์",
  createThemeSimple: "เรียบง่าย",
  createCategoryFamilyActivities: "กิจกรรมครอบครัว",
  createCategoryTravel: "ไปเที่ยว",
  createCategorySpecialOccasions: "วันสำคัญ",
  createCategoryDailyLife: "ชีวิตประจำวัน",
  createCategoryOther: "อื่น ๆ",
  createSubmit: "บันทึกฉบับร่าง",
  createSubmitting: "กำลังบันทึก...",
  createErrorPrefix: "สร้างความทรงจำไม่สำเร็จ: ",
  draftEditTitle: "แก้ไขข้อมูลฉบับร่าง",
  draftEditNote: "การแก้ไขมีผลกับฉบับร่าง ฉบับเผยแพร่จะเปลี่ยนเมื่อกดเผยแพร่ใหม่อีกครั้ง",
  draftEditSave: "บันทึกฉบับร่าง",
  draftEditSaving: "กำลังบันทึก...",
  draftEditSaved: "บันทึกข้อมูลฉบับร่างแล้ว",
  draftEditErrorPrefix: "บันทึกฉบับร่างไม่สำเร็จ: ",
  conflictRefresh: "โหลดข้อมูลล่าสุด",
  draftTagsLabel: "แท็กสมาชิกในความทรงจำนี้",
  draftTagsHint: "เลือกสมาชิกที่เกี่ยวข้องได้หลายคน แท็กไม่เพิ่มสิทธิ์ดูหรือแก้รายการ",
  draftCoverLabel: "รูปปกความทรงจำ",
  draftCoverChoose: "เลือกรูปปกจากคลังสื่อ",
  draftCoverClear: "ล้างรูปปก",
  draftCoverNone: "ยังไม่ได้เลือกรูปปก",
  sceneManagerTitle: "จัดการฉากในฉบับร่าง",
  sceneManagerNote: "เพิ่มฉากจากคลังสื่อ แก้ข้อความ หรือเรียงลำดับฉากก่อนเผยแพร่",
  sceneManagerAdd: "เพิ่มฉากจากคลังสื่อ",
  sceneManagerSaveText: "บันทึกข้อความ",
  sceneManagerMoveUp: "เลื่อนขึ้น",
  sceneManagerMoveDown: "เลื่อนลง",
  sceneManagerDelete: "ลบฉาก",
  sceneManagerEmpty: "ยังไม่มีฉากในฉบับร่าง",
  sceneSavedNotice: "บันทึกฉากแล้ว",
  sceneErrorPrefix: "จัดการฉากไม่สำเร็จ: ",
  sceneTextLabel: "ข้อความในฉาก (ไม่บังคับ)",
  playerTitle: "โหมดเล่นความทรงจำ",
  playerPrevious: "ฉากก่อนหน้า",
  playerNext: "ฉากถัดไป",
  playerCounterPrefix: "ฉากที่",
  playerCounterMiddle: "จาก",
  playerUnavailable: "สื่อนี้ยังไม่พร้อมหรือถูกซ่อนอยู่",
  playerVideoUnsupported: "ไม่สามารถโหลดวิดีโอได้",
  playerClosingTitle: "จบความทรงจำ",
  playerClosingNote: "ขอบคุณที่อ่านจนจบ",
  sceneFanTitle: "พัดภาพความทรงจำ",
  sceneFanDescription: "เลือกภาพจากพัดภาพ หรือใช้รายการการ์ดด้านล่างเป็นทางเลือก",
  sceneFanOpen: "เปิดพัดภาพ",
  sceneFanClose: "ปิดพัดภาพ",
  sceneFanPickLabel: "หยิบภาพ",
  sceneFanSelectedLabel: "ภาพที่เลือก",
  sceneFanHint: "เลือกการ์ดเพื่อหยิบภาพออกมาดู",
  sceneUploadLabel: "อัปโหลดรูปหรือวิดีโอใหม่เป็นฉาก",
  sceneUploadConsent: "ข้าพเจ้ามีสิทธิ์อัปโหลดไฟล์นี้และยินยอมให้ใช้ในความทรงจำนี้",
  sceneUploadConsentRequired: "กรุณายืนยันสิทธิ์ก่อนอัปโหลดไฟล์",
  sceneUploadButton: "อัปโหลดและเพิ่มฉาก",
  sceneUploading: "กำลังอัปโหลด...",
  sceneUploadFailed: "อัปโหลดไฟล์ไม่สำเร็จ",
  sceneUploadCancel: "ยกเลิกการอัปโหลด",
  sceneUploadCancelled: "ยกเลิกการอัปโหลดแล้ว",
  sceneDuplicateTitle: "พบไฟล์นี้ในคลังแล้ว",
  sceneDuplicateDescription: "ไฟล์ที่เลือกตรงกับสื่อเดิมที่ใช้ได้ในความทรงจำนี้ เลือกใช้ไฟล์เดิมหรืออัปโหลดเป็นไฟล์ใหม่",
  sceneDuplicateCandidateUntitled: "สื่อในคลัง (ยังไม่ได้ตั้งชื่อ)",
  sceneDuplicateUseExisting: "ใช้ไฟล์เดิม",
  sceneDuplicateUploadNew: "อัปโหลดเป็นไฟล์ใหม่",
  sceneDuplicateCancel: "ยกเลิก",
  sceneDuplicatePending: "รอการเลือกไฟล์เดิม",
  createCancel: "ยกเลิก",
  lifecycleTitle: "จัดการความทรงจำ",
  lifecyclePublish: "เผยแพร่",
  lifecycleUnpublish: "ยกเลิกการเผยแพร่",
  lifecycleArchive: "เก็บเข้าคลัง",
  lifecycleUnarchive: "เปิดกลับจากคลัง",
  lifecycleDelete: "ลบถาวร",
  lifecycleWorking: "กำลังดำเนินการ...",
  lifecycleCancel: "ยกเลิก",
  lifecycleConfirm: "ยืนยัน",
  lifecycleRefresh: "โหลดข้อมูลล่าสุด",
  lifecyclePublishSuccess: "เผยแพร่ความทรงจำแล้ว",
  lifecycleUnpublishSuccess: "ยกเลิกการเผยแพร่แล้ว รายการถูกซ่อนจากผู้ชมจนกว่าจะเผยแพร่อีกครั้ง",
  lifecycleArchiveSuccess: "เก็บความทรงจำเข้าคลังแล้ว อ่านได้อย่างเดียวจนกว่าจะเปิดกลับ",
  lifecycleUnarchiveSuccess: "เปิดกลับจากคลังแล้ว",
  lifecycleDeleteSuccess: "ลบความทรงจำถาวรแล้ว",
  listDeletedNotice: "ลบความทรงจำถาวรแล้ว",
  lifecycleErrorPrefix: "ดำเนินการไม่สำเร็จ: ",
  confirmUnpublishTitle: "ยืนยันยกเลิกการเผยแพร่",
  confirmUnpublishDescription:
    "ผู้ชมจะไม่เห็นรายการนี้และยอดถูกใจจนกว่าจะเผยแพร่อีกครั้ง ข้อมูลฉบับเผยแพร่เดิมยังถูกเก็บไว้",
  confirmArchiveTitle: "ยืนยันเก็บเข้าคลัง",
  confirmArchiveDescription: "รายการจะอ่านได้อย่างเดียวและเพิ่มหรือยกเลิกถูกใจไม่ได้จนกว่าจะเปิดกลับจากคลัง",
  confirmDeleteTitle: "ยืนยันลบถาวร",
  confirmDeleteDescription: "ลบความทรงจำนี้ถาวร กู้คืนไม่ได้ รวมถึงฉาก แท็ก และยอดถูกใจ แต่ไม่ลบไฟล์สื่อที่ใช้ที่อื่น",
} as const;

export type MemoryLifecycleAction = "publish" | "unpublish" | "archive" | "unarchive" | "delete";

export const MEMORY_LIFECYCLE_LABEL: Record<MemoryLifecycleAction, string> = {
  publish: MEMORIES_CONTENT.lifecyclePublish,
  unpublish: MEMORIES_CONTENT.lifecycleUnpublish,
  archive: MEMORIES_CONTENT.lifecycleArchive,
  unarchive: MEMORIES_CONTENT.lifecycleUnarchive,
  delete: MEMORIES_CONTENT.lifecycleDelete,
};

export const MEMORY_LIFECYCLE_CONFIRM: Partial<
  Record<MemoryLifecycleAction, { title: string; description: string; confirmLabel: string }>
> = {
  unpublish: {
    title: MEMORIES_CONTENT.confirmUnpublishTitle,
    description: MEMORIES_CONTENT.confirmUnpublishDescription,
    confirmLabel: MEMORIES_CONTENT.lifecycleUnpublish,
  },
  archive: {
    title: MEMORIES_CONTENT.confirmArchiveTitle,
    description: MEMORIES_CONTENT.confirmArchiveDescription,
    confirmLabel: MEMORIES_CONTENT.lifecycleArchive,
  },
  delete: {
    title: MEMORIES_CONTENT.confirmDeleteTitle,
    description: MEMORIES_CONTENT.confirmDeleteDescription,
    confirmLabel: MEMORIES_CONTENT.lifecycleDelete,
  },
};

export const MEMORY_LIFECYCLE_ACTIONS_BY_STATUS: Record<
  "draft" | "published" | "archived",
  readonly MemoryLifecycleAction[]
> = {
  draft: ["publish", "archive", "delete"],
  published: ["unpublish", "archive", "delete"],
  archived: ["unarchive", "delete"],
};
