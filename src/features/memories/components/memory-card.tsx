import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { AmbientPhotoFloat } from "@/components/motion/ambient-photo-float";
import { MediaImage } from "@/features/media/components/media-image";
import {
  MEMORIES_CONTENT,
  resolveMemoryAudienceLabel,
  resolveMemoryCategoryLabel,
  resolveMemoryFormatLabel,
  resolveMemoryThemeLabel,
} from "../constants/memories-content";
import type { MemoryListItemView } from "../types";
import { buildMemoryBloomStyle } from "../utils/build-memory-bloom-style";
import { formatMemoryEventDate } from "../utils/format-memory-event-date";
import type { MemoryLikeBloom } from "../utils/memory-like-bloom";
import { MemoryLikeChip } from "./memory-like-chip";

function MemoryCoverFallback() {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale/70 font-serif text-h2 font-semibold text-primary/80"
    >
      {MEMORIES_CONTENT.coverPlaceholder}
    </span>
  );
}

export type MemoryCardProps = {
  familyId: string;
  item: MemoryListItemView;
  likePending: boolean;
  likeDisabled?: boolean;
  likeBloom?: MemoryLikeBloom | null;
  onToggleLike: (memoryId: string) => void;
  itemIndex?: number;
};

export function MemoryCard({
  familyId,
  item,
  likePending,
  likeDisabled = false,
  likeBloom = null,
  onToggleLike,
  itemIndex = 0,
}: MemoryCardProps) {
  const coverId = item.coverMedia?.mediaId ?? null;
  const title = item.title;
  const likeLabel = item.likeInfo.likedByViewer
    ? MEMORIES_CONTENT.likeActionSelected
    : MEMORIES_CONTENT.likeAction;

  return (
    <article
      style={buildMemoryBloomStyle(itemIndex)}
      className="memory-bloom flex h-full flex-col overflow-hidden rounded-[20px] border border-gold-soft/70 bg-surface/95 shadow-soft"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-gold-soft/60 bg-gold-pale/60">
        {coverId ? (
          <AmbientPhotoFloat variant={itemIndex} className="relative h-full w-full">
            <MediaImage
              familyId={familyId}
              mediaId={coverId}
              variant="thumbnail"
              alt={`${MEMORIES_CONTENT.coverAltPrefix}: ${title}`}
              className="h-full w-full object-cover"
              fallback={<MemoryCoverFallback />}
            />
          </AmbientPhotoFloat>
        ) : (
          <MemoryCoverFallback />
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {item.archived ? <Badge tone="warning">{MEMORIES_CONTENT.archivedBadge}</Badge> : null}
          <Badge tone="neutral">{resolveMemoryFormatLabel(item.format)}</Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <p className="text-meta text-muted">{formatMemoryEventDate(item.eventDate)}</p>
          <h3 className="line-clamp-2 font-serif text-h3 font-semibold text-foreground">{title}</h3>
          {item.description ? (
            <p className="line-clamp-2 text-meta text-muted">{item.description}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="primary">{resolveMemoryCategoryLabel(item.category)}</Badge>
          <Badge tone="neutral">{resolveMemoryThemeLabel(item.theme)}</Badge>
          <Badge tone="neutral">{resolveMemoryAudienceLabel(item.audience)}</Badge>
        </div>
        <p className="text-meta text-muted">
          {`${item.sceneCount} ${MEMORIES_CONTENT.sceneUnit} · ${MEMORIES_CONTENT.tagPrefix} ${item.tagMemberIds.length} ${MEMORIES_CONTENT.tagSuffix}`}
        </p>
        <ButtonLink
          href={`/families/${familyId}/memories/${item.memoryId}`}
          variant="secondary"
          className="w-full"
        >
          {MEMORIES_CONTENT.detailLinkLabel}
        </ButtonLink>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          {item.archived ? (
            <p className="text-meta font-medium text-muted">
              {`${MEMORIES_CONTENT.favoriteSummaryPrefix} ${item.likeInfo.count} ${MEMORIES_CONTENT.favoriteSummarySuffix} · ${MEMORIES_CONTENT.archivedLikeReadOnly}`}
            </p>
          ) : (
            <MemoryLikeChip
              pressed={item.likeInfo.likedByViewer}
              label={
                likePending ? MEMORIES_CONTENT.likeSaving : `${likeLabel} ${item.likeInfo.count}`
              }
              bloom={likeBloom}
              disabled={likePending || likeDisabled}
              busy={likePending}
              onToggle={() => onToggleLike(item.memoryId)}
            />
          )}
        </div>
      </div>
    </article>
  );
}
