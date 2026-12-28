"use client";

import { useContext } from "react";
import { Badge } from "@/components/ui/badge";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { MemoryLikeContext } from "../hooks/memory-like-context";
import { MemoryLikeChip } from "./memory-like-chip";

export function MemoryLikeControl() {
  const control = useContext(MemoryLikeContext);
  const buttonLabel = control?.pending
    ? MEMORIES_CONTENT.likeSaving
    : control?.likes.likedByViewer
      ? MEMORIES_CONTENT.likeActionSelected
      : MEMORIES_CONTENT.likeAction;

  return control ? (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {control.canToggle ? (
          <MemoryLikeChip
            pressed={control.likes.likedByViewer}
            label={`${buttonLabel} ${control.likes.count}`}
            bloom={control.bloom}
            disabled={control.pending}
            busy={control.pending}
            onToggle={() => control.toggleLike("section")}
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
      {control.sectionError ? (
        <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
          {`${MEMORIES_CONTENT.detailLikesErrorPrefix}${control.sectionError}`}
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
  ) : null;
}
