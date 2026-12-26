export const MEMORY_STATUSES = ["draft", "published", "archived"] as const;
export type MemoryStatus = (typeof MEMORY_STATUSES)[number];

export const MEMORY_CATEGORIES = [
  "family_activities",
  "travel",
  "special_occasions",
  "daily_life",
  "other",
] as const;
export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export const MEMORY_THEMES = ["photo_book", "polaroid", "simple"] as const;
export type MemoryTheme = (typeof MEMORY_THEMES)[number];

export const MEMORY_FORMATS = ["album", "scene"] as const;
export type MemoryFormat = (typeof MEMORY_FORMATS)[number];

export const MEMORY_AUDIENCE_TYPES = ["family", "group"] as const;
export type MemoryAudienceType = (typeof MEMORY_AUDIENCE_TYPES)[number];

export const EVENT_DATE_PRECISIONS = ["unknown", "year", "month", "day"] as const;
export type EventDatePrecision = (typeof EVENT_DATE_PRECISIONS)[number];

export const MEMORY_DEFAULTS = {
  category: "family_activities",
  theme: "photo_book",
  format: "album",
  audience: "family",
} as const;

export const MEMORY_EVENT_YEAR_BOUNDS = {
  min: 1,
  max: 9999,
} as const;

/**
 * Provisional field limits for IT-015 Slice 1 (the frozen contract requires
 * max lengths but numeric values remain open for QA/UX sign-off).
 */
export const MEMORY_LIMITS = {
  titleMaxLength: 120,
  descriptionMaxLength: 2000,
  sceneTextMaxLength: 500,
  scenesMax: 22,
  imageScenesMax: 20,
  videoScenesMax: 2,
  videoMaxDurationSeconds: 600,
  tagMembersMax: 50,
} as const;

export const MEMORY_LIST_PAGE = {
  defaultLimit: 20,
  maxLimit: 50,
} as const;

export const MEMORY_AUDIT_ACTIONS = {
  memoryCreate: "memory_create",
  memoryDraftUpdate: "memory_draft_update",
  memorySceneAdd: "memory_scene_add",
  memorySceneUpdate: "memory_scene_update",
  memorySceneDelete: "memory_scene_delete",
  memorySceneReorder: "memory_scene_reorder",
  memorySelfUntag: "memory_self_untag",
  memoryTagConsent: "memory_tag_consent",
  memoryPublish: "memory_publish",
  memoryUnpublish: "memory_unpublish",
  memoryArchive: "memory_archive",
  memoryUnarchive: "memory_unarchive",
  memoryLike: "memory_like",
  memoryUnlike: "memory_unlike",
  memoryDelete: "memory_delete",
} as const;
