"use client";

import { VerifiedNotice } from "@/components/motion/verified-notice";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MediaImage } from "@/features/media/components/media-image";
import { MediaLibraryPicker } from "@/features/media/components/media-library-picker";
import { useState } from "react";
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
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadConsent, setUploadConsent] = useState(false);
  const control = useMemorySceneManager({
    familyId,
    memoryId,
    initialScenes,
    initialDraftRevision,
  });
  const uploading = control.pendingId === "upload" && !control.pendingDuplicate;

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
        control.noticeVerified ? (
          <VerifiedNotice message={control.noticeMessage} />
        ) : (
          <p role="status" className="our-notice-reveal text-meta font-medium text-success">
            {control.noticeMessage}
          </p>
        )
      ) : null}
      {control.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger-soft/40 px-3 py-2.5"
        >
          <p className="text-meta font-medium text-danger">{control.errorMessage}</p>
          <Button
            type="button"
            variant="secondary"
            disabled={control.pendingId !== null}
            onClick={control.refreshLatest}
          >
            {MEMORIES_CONTENT.conflictRefresh}
          </Button>
        </div>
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
      <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
        <label
          htmlFor="memory-scene-upload-file"
          className="text-label font-medium text-foreground"
        >
          {MEMORIES_CONTENT.sceneUploadLabel}
        </label>
        <input
          id="memory-scene-upload-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4"
          className="min-h-12 w-full text-meta text-foreground"
          onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)}
        />
        <label className="flex min-h-12 cursor-pointer items-start gap-3 text-meta text-foreground">
          <input
            type="checkbox"
            className="mt-1 size-5 accent-primary"
            checked={uploadConsent}
            onChange={(event) => setUploadConsent(event.target.checked)}
          />
          <span>{MEMORIES_CONTENT.sceneUploadConsent}</span>
        </label>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="primary"
            disabled={control.pendingId !== null || !uploadFile}
            onClick={() => {
              void (uploadFile
                ? control.uploadAndAdd(uploadFile, uploadConsent)
                : Promise.resolve(false));
            }}
          >
            {uploading ? MEMORIES_CONTENT.sceneUploading : MEMORIES_CONTENT.sceneUploadButton}
          </Button>
          {uploading ? (
            <Button type="button" variant="secondary" onClick={() => void control.cancelUpload()}>
              {MEMORIES_CONTENT.sceneUploadCancel}
            </Button>
          ) : null}
        </div>
      </div>
      {control.pendingDuplicate ? (
        <div
          role="group"
          aria-label={MEMORIES_CONTENT.sceneDuplicateTitle}
          className="flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning-soft/30 p-3"
        >
          <div className="flex flex-col gap-0.5">
            <h3 className="font-serif text-label font-semibold text-foreground">
              {MEMORIES_CONTENT.sceneDuplicateTitle}
            </h3>
            <p className="text-meta text-ink-2">{MEMORIES_CONTENT.sceneDuplicateDescription}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {control.pendingDuplicate.candidates.map((candidate, index) => {
              const candidateTitle =
                candidate.sourceMetadata.name ?? MEMORIES_CONTENT.sceneDuplicateCandidateUntitled;
              return (
                <li
                  key={candidate.mediaId}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-gold-soft/70 bg-surface/90 p-2"
                >
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-gold-soft bg-gold-pale">
                    <MediaImage
                      familyId={familyId}
                      mediaId={candidate.mediaId}
                      variant="thumbnail"
                      alt={`${candidateTitle} (${index + 1})`}
                      className="h-full w-full object-cover"
                      fallback={
                        <span
                          aria-hidden="true"
                          className="grid h-full w-full place-items-center text-meta text-muted"
                        >
                          {MEMORIES_CONTENT.sceneDuplicateCandidateUntitled}
                        </span>
                      }
                      loading="eager"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label font-semibold text-foreground">
                      {candidateTitle}
                    </p>
                    {candidate.sourceMetadata.photoDate ? (
                      <p className="text-meta text-muted">{candidate.sourceMetadata.photoDate}</p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={control.duplicateBusy}
                    aria-label={`${MEMORIES_CONTENT.sceneDuplicateUseExisting}: ${candidateTitle}`}
                    onClick={() => {
                      void control.chooseDuplicateExisting(candidate.mediaId);
                    }}
                  >
                    {MEMORIES_CONTENT.sceneDuplicateUseExisting}
                  </Button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              disabled={control.duplicateBusy}
              onClick={() => {
                void control.chooseDuplicateUploadNew();
              }}
            >
              {control.duplicateBusy
                ? MEMORIES_CONTENT.sceneDuplicatePending
                : MEMORIES_CONTENT.sceneDuplicateUploadNew}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={control.duplicateBusy}
              onClick={() => void control.cancelUpload()}
            >
              {MEMORIES_CONTENT.sceneDuplicateCancel}
            </Button>
          </div>
        </div>
      ) : null}
      {control.scenes.length === 0 ? (
        <p className="text-meta text-muted">{MEMORIES_CONTENT.sceneManagerEmpty}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {control.scenes.map((scene, index) => {
            const textValue = control.textDrafts[scene.sceneId] ?? scene.text ?? "";
            const pending = control.pendingId === scene.sceneId;
            const arrived = control.arrivedSceneId === scene.sceneId;
            return (
              <li
                key={scene.sceneId}
                data-scene-arrival={arrived ? "polaroid" : undefined}
                className={`flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row${arrived ? " memory-scene-polaroid" : ""}`}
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
