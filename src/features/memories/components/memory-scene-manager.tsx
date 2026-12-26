"use client";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MediaImage } from "@/features/media/components/media-image";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { MEMORIES_CONTENT } from "../constants/memories-content";
import { useMemorySceneManager } from "../hooks/use-memory-scene-manager";
import type { MemoryView } from "@/domain/schemas/memory";

export type MemorySceneManagerProps = {
  familyId: string;
  memoryId: string;
  initialScenes: MemoryView["scenes"];
  initialDraftRevision: number;
};

export function MemorySceneManager({
  familyId,
  memoryId,
  initialScenes,
  initialDraftRevision,
}: MemorySceneManagerProps) {
  const control = useMemorySceneManager({
    familyId,
    memoryId,
    initialScenes,
    initialDraftRevision,
  });

  return (
    <section
      aria-labelledby="memory-scene-manager-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="memory-scene-manager-heading"
          className="font-serif text-h2 font-semibold text-foreground"
        >
          {MEMORIES_CONTENT.sceneManagerTitle}
        </h2>
        <p className="text-meta text-muted">{MEMORIES_CONTENT.sceneManagerNote}</p>
      </div>
      {control.noticeMessage ? (
        <p role="status" className="text-meta font-medium text-success">
          {control.noticeMessage}
        </p>
      ) : null}
      {control.errorMessage ? (
        <p role="alert" className="text-meta font-medium text-danger">
          {control.errorMessage}
        </p>
      ) : null}
      <div>
        <Button
          type="button"
          variant="secondary"
          disabled={control.pendingId !== null}
          onClick={control.openPicker}
        >
          {MEMORIES_CONTENT.sceneManagerAdd}
        </Button>
      </div>
      {control.showPicker ? (
        <MediaLibraryPicker
          familyId={familyId}
          onSelect={async (mediaId) => {
            await control.addScene(mediaId);
            return true;
          }}
          onClose={control.closePicker}
        />
      ) : null}
      {control.scenes.length === 0 ? (
        <p className="text-meta text-muted">{MEMORIES_CONTENT.sceneManagerEmpty}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {control.scenes.map((scene, index) => {
            const textValue = control.textDrafts[scene.sceneId] ?? scene.text ?? "";
            const pending = control.pendingId === scene.sceneId;
            return (
              <li
                key={scene.sceneId}
                className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row"
              >
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg border border-gold-soft bg-gold-pale/60 sm:w-40">
                  <MediaImage
                    familyId={familyId}
                    mediaId={scene.mediaId}
                    variant={scene.mediaType === "video" ? "poster" : "thumbnail"}
                    alt={`${MEMORIES_CONTENT.detailSceneAltPrefix} ${index + 1}`}
                    className="h-full w-full object-cover"
                    fallback={
                      <span
                        aria-hidden="true"
                        className="grid h-full w-full place-items-center text-meta text-muted"
                      >
                        {MEMORIES_CONTENT.coverPlaceholder}
                      </span>
                    }
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="text-meta text-muted">
                    {`${MEMORIES_CONTENT.detailScenePositionPrefix} ${index + 1}`}
                  </p>
                  <TextField
                    id={`memory-scene-text-${scene.sceneId}`}
                    label={MEMORIES_CONTENT.sceneTextLabel}
                    maxLength={500}
                    value={textValue}
                    onChange={(event) => control.setTextDraft(scene.sceneId, event.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={control.pendingId !== null}
                      onClick={() => void control.saveSceneText(scene.sceneId, scene.text)}
                    >
                      {control.pendingId === scene.sceneId
                        ? MEMORIES_CONTENT.lifecycleWorking
                        : MEMORIES_CONTENT.sceneManagerSaveText}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={pending || control.pendingId !== null || index === 0}
                      onClick={() => void control.moveScene(index, -1)}
                    >
                      {MEMORIES_CONTENT.sceneManagerMoveUp}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={
                        pending || control.pendingId !== null || index === control.scenes.length - 1
                      }
                      onClick={() => void control.moveScene(index, 1)}
                    >
                      {MEMORIES_CONTENT.sceneManagerMoveDown}
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={control.pendingId !== null}
                      onClick={() => void control.deleteScene(scene.sceneId)}
                    >
                      {MEMORIES_CONTENT.sceneManagerDelete}
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
