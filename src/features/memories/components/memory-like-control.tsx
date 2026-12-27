"use client";

import { Badge } from "@/components/ui/badge";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { useMemoryLikeControl } from "../hooks/use-memory-like-control";
import type { MemoryLikeStateView } from "../types";
import { MemoryLikeChip } from "./memory-like-chip";

export type MemoryLikeControlProps = {
  familyId: string;
  memoryId: string;
  initialLikes: MemoryLikeStateView;
  canToggle: boolean;
};

export function MemoryLikeControl({
  familyId,
  memoryId,
  initialLikes,
  canToggle,
}: MemoryLikeControlProps) {
  const control = useMemoryLikeControl({ familyId, memoryId, initialLikes, canToggle });
  const buttonLabel = control.pending
    ? MEMORIES_CONTENT.likeSaving
    : control.likes.likedByViewer
      ? MEMORIES_CONTENT.likeActionSelected
      : MEMORIES_CONTENT.likeAction;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {canToggle ? (
          <MemoryLikeChip
            pressed={control.likes.likedByViewer}
            label={`${buttonLabel} ${control.likes.count}`}
            bloom={control.bloom}
            onToggle={control.toggleLike}
          />
        ) : (
          <Badge tone="neutral">
            {`${MEMORIES_CONTENT.favoriteSummaryPrefix} ${control.likes.count} ${MEMORIES_CONTENT.favoriteSummarySuffix} · ${MEMORIES_CONTENT.detailLikesReadOnly}`}
          </Badge>
        )}
        <p className="text-meta text-muted">
          {`${MEMORIES_CONTENT.favoriteSummaryPrefix} ${control.likes.count} ${MEMORIES_CONTENT.favoriteSummarySuffix}`}
        </p>
      </div>
      {control.error ? (
        <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
          {`${MEMORIES_CONTENT.detailLikesErrorPrefix}${control.error}`}
        </p>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="text-meta font-medium text-foreground">
          {MEMORIES_CONTENT.detailLikesNamesTitle}
        </p>
        {control.likes.likedBy.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {control.likes.likedBy.map((liker) => (
              <li key={liker.userId}>
                <Badge tone="primary">{liker.username}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-meta text-muted">{MEMORIES_CONTENT.detailLikesEmpty}</p>
        )}
      </div>
    </div>
  );
}
