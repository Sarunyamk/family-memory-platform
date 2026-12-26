import type { MemoryDetailView } from "@/domain/schemas/memory";
import {
  MEMORIES_CONTENT,
  resolveMemoryAudienceLabel,
  resolveMemoryCategoryLabel,
  resolveMemoryFormatLabel,
  resolveMemoryThemeLabel,
} from "../constants/memories-content";
import type { MemoryDetailDisplay } from "../types";
import { formatMemoryEventDate } from "./format-memory-event-date";

/** Maps the actor-scoped API detail view into the review display model. */
export function buildMemoryDetailDisplay(detail: MemoryDetailView): MemoryDetailDisplay {
  const published = detail.published;
  if (published) {
    return {
      memoryId: detail.memoryId,
      title: published.title,
      description: published.description,
      eventDateLabel: formatMemoryEventDate(published.eventDate),
      categoryLabel: resolveMemoryCategoryLabel(published.category),
      themeLabel: resolveMemoryThemeLabel(published.theme),
      formatLabel: resolveMemoryFormatLabel(published.format),
      audienceLabel: resolveMemoryAudienceLabel(published.audience),
      status: detail.status,
      statusLabel:
        detail.status === "archived"
          ? MEMORIES_CONTENT.archivedBadge
          : MEMORIES_CONTENT.detailPublishedTitle,
      archived: detail.status === "archived",
      isDraftOnly: false,
      canManage: detail.draft !== null,
      scenes: published.scenes.map((scene) => ({
        sceneId: scene.sceneId,
        mediaId: scene.media.mediaId,
        mediaType: scene.mediaType,
        text: scene.text,
        unavailableReason: scene.media.placeholder ? scene.media.reason : null,
      })),
      likes: detail.likes,
    };
  }
  const draft = detail.draft;
  if (draft) {
    return {
      memoryId: detail.memoryId,
      title: draft.title ?? MEMORIES_CONTENT.detailUntitled,
      description: draft.description,
      eventDateLabel: formatMemoryEventDate(draft.eventDate),
      categoryLabel: resolveMemoryCategoryLabel(draft.category),
      themeLabel: resolveMemoryThemeLabel(draft.theme),
      formatLabel: resolveMemoryFormatLabel(draft.format),
      audienceLabel: resolveMemoryAudienceLabel(draft.audience),
      status: detail.status,
      statusLabel: MEMORIES_CONTENT.detailDraftTitle,
      archived: false,
      isDraftOnly: true,
      canManage: true,
      scenes: draft.scenes.map((scene) => ({
        sceneId: scene.sceneId,
        mediaId: scene.mediaId,
        mediaType: scene.mediaType,
        text: scene.text,
        unavailableReason: null,
      })),
      likes: null,
    };
  }
  throw new Error("Memory detail has no visible draft or published edition");
}
