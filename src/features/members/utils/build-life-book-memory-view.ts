import type { LifeBookMemoryApiCard, LifeBookMemoryView } from "../types";
import { formatLifeBookEventDate } from "./format-life-book-event-date";

export function buildLifeBookMemoryView(card: LifeBookMemoryApiCard): LifeBookMemoryView {
  return {
    memoryId: card.memoryId,
    title: card.title,
    eventDateLabel: formatLifeBookEventDate(card.eventDate),
    archived: card.archived,
    likeSummary:
      card.likeInfo && card.likeInfo.count > 0 ? `ถูกใจ ${card.likeInfo.count} ครั้ง` : null,
    coverMediaId: card.coverMedia && !card.coverMedia.placeholder ? card.coverMedia.mediaId : null,
  };
}
