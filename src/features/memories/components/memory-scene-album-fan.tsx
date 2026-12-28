"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/features/media/components/media-image";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import type { MemoryDetailSceneDisplay } from "../types";
import { buildSceneFanStyle } from "../utils/build-scene-fan-style";

export type MemorySceneAlbumFanProps = {
  familyId: string;
  scenes: readonly MemoryDetailSceneDisplay[];
};

function SceneFanFallback() {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale/70 text-muted"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <circle cx="9" cy="10" r="2" />
        <path d="M4 17l5-4 3 2 4-4 4 4" />
      </svg>
    </span>
  );
}

/**
 * Optional interactive fan-spread album for Memory scenes. The existing scene
 * list below stays available as the touch/keyboard-friendly alternative; the
 * open button and every pulled-out card are real buttons, and motion is CSS
 * only with a static reduced-motion fallback.
 */
export function MemorySceneAlbumFan({ familyId, scenes }: MemorySceneAlbumFanProps) {
  const [open, setOpen] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const selectedIndex = scenes.findIndex((scene) => scene.sceneId === selectedSceneId);
  const selectedScene = selectedIndex >= 0 ? scenes[selectedIndex] : null;

  return (
    <div
      data-scene-fan-mode={open ? "open" : "closed"}
      className="flex flex-col gap-3 rounded-xl border border-gold-soft/70 bg-gold-pale/30 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-serif text-h3 font-semibold text-foreground">
            {MEMORIES_CONTENT.sceneFanTitle}
          </h3>
          <p className="text-meta text-muted">{MEMORIES_CONTENT.sceneFanDescription}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? MEMORIES_CONTENT.sceneFanClose : MEMORIES_CONTENT.sceneFanOpen}
        </Button>
      </div>
      {open ? (
        <div className="flex flex-col gap-2">
          <div
            role="group"
            aria-label={MEMORIES_CONTENT.sceneFanTitle}
            data-scene-fan-stage="true"
            className="our-scene-fan relative mx-auto h-[232px] w-full max-w-[360px] overflow-hidden"
          >
            {scenes.map((scene, index) => {
              const sceneNumber = index + 1;
              const selected = scene.sceneId === selectedSceneId;
              const isVideo = scene.mediaType === "video";
              const canShowMedia = Boolean(scene.mediaId) && !scene.unavailableReason;
              return (
                <button
                  key={scene.sceneId}
                  type="button"
                  aria-pressed={selected}
                  data-scene-fan-card={sceneNumber}
                  data-scene-fan-selected={selected ? "true" : "false"}
                  style={buildSceneFanStyle(index, scenes.length, selected)}
                  onClick={() => setSelectedSceneId(selected ? null : scene.sceneId)}
                  className={joinClassNames(
                    "our-scene-fan-card rounded-xl border border-gold-soft/80 bg-surface p-1.5 shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                    selected && "our-scene-fan-card--selected",
                  )}
                >
                  <span className="sr-only">{`${MEMORIES_CONTENT.sceneFanPickLabel} `}</span>
                  <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-lg border border-gold-soft/60 bg-gold-pale/60">
                    {canShowMedia && scene.mediaId ? (
                      <MediaImage
                        familyId={familyId}
                        mediaId={scene.mediaId}
                        variant={isVideo ? "poster" : "thumbnail"}
                        alt=""
                        className="h-full w-full object-cover"
                        fallback={<SceneFanFallback />}
                      />
                    ) : (
                      <SceneFanFallback />
                    )}
                  </span>
                  <span className="mt-1 block truncate text-center text-meta font-medium text-muted">
                    {`${MEMORIES_CONTENT.detailScenePositionPrefix} ${sceneNumber}`}
                  </span>
                </button>
              );
            })}
          </div>
          {selectedScene ? (
            <div
              role="status"
              aria-live="polite"
              data-scene-fan-caption="selected"
              className="flex flex-col gap-0.5 rounded-lg border border-gold-soft/60 bg-surface/80 px-3 py-2 text-center"
            >
              <p className="text-meta font-medium text-primary">
                {`${MEMORIES_CONTENT.sceneFanSelectedLabel} · ${MEMORIES_CONTENT.detailScenePositionPrefix} ${selectedIndex + 1}`}
              </p>
              {selectedScene.text ? (
                <p className="text-body text-ink-2">{selectedScene.text}</p>
              ) : null}
            </div>
          ) : (
            <p className="text-center text-meta text-muted">{MEMORIES_CONTENT.sceneFanHint}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
