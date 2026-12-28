"use client";

import { useContext } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { MemoryLikeContext } from "../hooks/memory-like-context";
import { MemoryLikeChip } from "./memory-like-chip";

export type MemorySceneClosingCardProps = {
  familyId: string;
};

/**
 * End-of-scenes card shown on the last player scene. It offers optional
 * back-to-list and Like actions without forcing navigation; drafts without a
 * Like state only show the back action.
 */
export function MemorySceneClosingCard({ familyId }: MemorySceneClosingCardProps) {
  const control = useContext(MemoryLikeContext);
  const likeLabel = control
    ? control.pending
      ? MEMORIES_CONTENT.likeSaving
      : control.likes.likedByViewer
        ? MEMORIES_CONTENT.likeActionSelected
        : MEMORIES_CONTENT.likeAction
    : "";

  return (
    <section
      aria-labelledby="memory-player-closing-heading"
      className="our-closing-card flex flex-col gap-3 rounded-xl border border-gold-soft/70 bg-gold-pale/50 p-4"
    >
      <div className="flex flex-col items-center gap-1 text-center">
        <h4
          id="memory-player-closing-heading"
          className="font-serif text-h3 font-semibold text-foreground"
        >
          {MEMORIES_CONTENT.playerClosingTitle}
        </h4>
        <p className="text-meta text-muted">{MEMORIES_CONTENT.playerClosingNote}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <ButtonLink href={`/families/${familyId}/memories`} variant="secondary">
          {MEMORIES_CONTENT.backToMemories}
        </ButtonLink>
        {control ? (
          control.canToggle ? (
            <MemoryLikeChip
              pressed={control.likes.likedByViewer}
              label={`${likeLabel} ${control.likes.count}`}
              bloom={control.bloom}
              disabled={control.pending}
              busy={control.pending}
              onToggle={() => control.toggleLike("closing")}
            />
          ) : (
            <Badge tone="neutral">
              {`${MEMORIES_CONTENT.favoriteSummaryPrefix} ${control.likes.count} ${MEMORIES_CONTENT.favoriteSummarySuffix} · ${MEMORIES_CONTENT.detailLikesReadOnly}`}
            </Badge>
          )
        ) : null}
      </div>
      {control?.closingError ? (
        <p role="alert" className="our-notice-reveal text-center text-meta font-medium text-danger">
          {`${MEMORIES_CONTENT.detailLikesErrorPrefix}${control.closingError}`}
        </p>
      ) : null}
    </section>
  );
}
