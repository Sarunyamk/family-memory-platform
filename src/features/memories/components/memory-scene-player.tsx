"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AmbientPhotoFloat } from "@/components/motion/ambient-photo-float";
import { MediaImage } from "@/features/media/components/media-image";
import { useMediaAccessUrl } from "@/features/media/hooks/use-media-access-url";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { useMemoryScenePlayer } from "../hooks/use-memory-scene-player";
import type { MemoryDetailSceneDisplay } from "../types";
import { MemorySceneClosingCard } from "./memory-scene-closing-card";

function PlayerUnavailable() {
  return (
    <p className="grid h-full w-full place-items-center bg-gold-pale/70 p-4 text-center text-meta font-medium text-muted">
      {MEMORIES_CONTENT.playerUnavailable}
    </p>
  );
}

function PlayerVideo({
  familyId,
  mediaId,
  label,
}: {
  familyId: string;
  mediaId: string;
  label: string;
}) {
  const access = useMediaAccessUrl({ familyId, mediaId, variant: "primary" });
  return access.url && !access.failed ? (
    <video
      src={access.url}
      controls
      playsInline
      aria-label={label}
      className="h-full w-full bg-black object-contain"
    />
  ) : (
    <PlayerUnavailable />
  );
}

export type MemoryScenePlayerProps = {
  familyId: string;
  scenes: readonly MemoryDetailSceneDisplay[];
  oldPhotoReveal?: boolean;
};

export function MemoryScenePlayer({
  familyId,
  scenes,
  oldPhotoReveal = false,
}: MemoryScenePlayerProps) {
  const player = useMemoryScenePlayer(scenes.length);
  const scene = scenes[player.currentIndex];
  const sceneMotionClass =
    player.direction === "forward"
      ? "memory-player-scene--forward"
      : player.direction === "backward"
        ? "memory-player-scene--backward"
        : null;

  return scenes.length > 0 && scene ? (
    <section
      aria-labelledby="memory-player-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="memory-player-heading" className="font-serif text-h3 font-semibold text-foreground">
          {MEMORIES_CONTENT.playerTitle}
        </h3>
        <Badge tone="neutral">
          {`${MEMORIES_CONTENT.playerCounterPrefix} ${player.currentIndex + 1} ${MEMORIES_CONTENT.playerCounterMiddle} ${scenes.length}`}
        </Badge>
      </div>
      <div
        key={scene.sceneId}
        className={joinClassNames("memory-player-scene flex flex-col gap-3", sceneMotionClass)}
      >
        <div
          data-old-photo-reveal={oldPhotoReveal ? "true" : undefined}
          className={joinClassNames(
            scene.mediaType === "video"
              ? "relative aspect-video w-full overflow-hidden rounded-xl border border-gold-soft/70 bg-gold-pale/60"
              : "relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-gold-soft/70 bg-gold-pale/60",
            oldPhotoReveal ? "our-old-photo-reveal" : null,
          )}
        >
          {scene.mediaId && !scene.unavailableReason ? (
            scene.mediaType === "video" ? (
              <PlayerVideo
                familyId={familyId}
                mediaId={scene.mediaId}
                label={`${MEMORIES_CONTENT.detailSceneVideoAltPrefix} ${player.currentIndex + 1}`}
              />
            ) : (
              <AmbientPhotoFloat variant={player.currentIndex} className="relative h-full w-full">
                <MediaImage
                  familyId={familyId}
                  mediaId={scene.mediaId}
                  variant="preview"
                  alt={`${MEMORIES_CONTENT.detailSceneAltPrefix} ${player.currentIndex + 1}`}
                  className="h-full w-full object-contain"
                  fallback={<PlayerUnavailable />}
                />
              </AmbientPhotoFloat>
            )
          ) : (
            <PlayerUnavailable />
          )}
        </div>
        {scene.text ? <p className="text-body text-ink-2">{scene.text}</p> : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={player.isFirst}
          onClick={player.goPrevious}
        >
          {MEMORIES_CONTENT.playerPrevious}
        </Button>
        <Button type="button" variant="secondary" disabled={player.isLast} onClick={player.goNext}>
          {MEMORIES_CONTENT.playerNext}
        </Button>
      </div>
      {player.isLast ? <MemorySceneClosingCard familyId={familyId} /> : null}
    </section>
  ) : null;
}
