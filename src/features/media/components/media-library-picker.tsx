"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/text-field";
import { MEDIA_PICKER_CONTENT } from "../constants/media-library-content";
import { useMediaLibraryPicker } from "../hooks/use-media-library-picker";
import type { MediaLibraryItemView } from "../types";
import { MediaImage } from "./media-image";

export type MediaLibraryPickerProps = {
  familyId: string;
  onSelect: (mediaId: string) => Promise<boolean>;
  onClose: () => void;
};

function pickerItemLabel(item: MediaLibraryItemView, index: number): string {
  return item.sourceMetadata.name ?? `${MEDIA_PICKER_CONTENT.altPrefix} ${index + 1}`;
}

function PickerPlaceholder() {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale/70 font-serif text-h2 font-semibold text-primary/80"
    >
      รูป
    </span>
  );
}

/**
 * Inline visible-library picker for reusing an existing Family media file.
 * Selection calls the parent's reuse flow, which re-checks source/target
 * rights server-side at commit time.
 */
export function MediaLibraryPicker({ familyId, onSelect, onClose }: MediaLibraryPickerProps) {
  const picker = useMediaLibraryPicker({ familyId, onSelect });
  const showList = picker.phase === "idle" && picker.items.length > 0;
  const showEmpty = picker.phase === "idle" && picker.items.length === 0;

  return (
    <section
      aria-label={MEDIA_PICKER_CONTENT.panelTitle}
      className="flex flex-col gap-3 rounded-2xl border border-gold-soft/80 bg-surface/95 p-3 shadow-soft"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h4 className="font-serif text-label font-semibold text-foreground">
            {MEDIA_PICKER_CONTENT.panelTitle}
          </h4>
          <p className="text-meta text-muted">{MEDIA_PICKER_CONTENT.panelDescription}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          disabled={picker.selectingId !== null}
          onClick={onClose}
        >
          {MEDIA_PICKER_CONTENT.closeAction}
        </Button>
      </div>
      <TextField
        id={`media-picker-search-${familyId}`}
        label={MEDIA_PICKER_CONTENT.searchLabel}
        placeholder={MEDIA_PICKER_CONTENT.searchPlaceholder}
        value={picker.query}
        onChange={(event) => picker.setQuery(event.target.value)}
        autoComplete="off"
      />
      {picker.phase === "loading" ? (
        <p role="status" className="text-meta text-muted">
          {MEDIA_PICKER_CONTENT.loading}
        </p>
      ) : null}
      {picker.phase === "error" ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
        >
          <span>
            {MEDIA_PICKER_CONTENT.errorPrefix}
            {picker.errorMessage}
          </span>
          <Button type="button" variant="secondary" onClick={picker.retry}>
            {MEDIA_PICKER_CONTENT.retry}
          </Button>
        </div>
      ) : null}
      {showEmpty ? (
        <EmptyState
          illustration={<AtteeMascot size="sm" state="empty" className="mx-auto" />}
          title={
            picker.hasActiveQuery
              ? MEDIA_PICKER_CONTENT.noResultsTitle
              : MEDIA_PICKER_CONTENT.emptyTitle
          }
          description={
            picker.hasActiveQuery
              ? MEDIA_PICKER_CONTENT.noResultsDescription
              : MEDIA_PICKER_CONTENT.emptyDescription
          }
        />
      ) : null}
      {showList ? (
        <>
          <ul className="grid max-h-[430px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
            {picker.items.map((item, index) => {
              const label = pickerItemLabel(item, index);
              const selecting = picker.selectingId === item.mediaId;
              return (
                <li key={item.mediaId}>
                  <div className="flex h-full flex-col gap-2 rounded-xl border border-border bg-background/50 p-2">
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-gold-soft bg-gold-pale">
                      <MediaImage
                        familyId={familyId}
                        mediaId={item.mediaId}
                        variant="thumbnail"
                        alt={label}
                        className="h-full w-full object-cover"
                        fallback={<PickerPlaceholder />}
                      />
                    </div>
                    <p className="line-clamp-2 text-meta font-medium text-foreground">
                      {item.sourceMetadata.name ?? MEDIA_PICKER_CONTENT.untitledItem}
                    </p>
                    <Button
                      type="button"
                      variant={selecting ? "primary" : "secondary"}
                      disabled={picker.selectingId !== null}
                      onClick={() => {
                        void picker.choose(item.mediaId);
                      }}
                      aria-label={`${MEDIA_PICKER_CONTENT.selectAction}: ${label}`}
                    >
                      {selecting
                        ? MEDIA_PICKER_CONTENT.selectingAction
                        : MEDIA_PICKER_CONTENT.selectAction}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          {picker.loadMoreError ? (
            <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
              {picker.loadMoreError}
            </p>
          ) : null}
          {picker.pageInfo.hasMore ? (
            <Button
              type="button"
              variant="ghost"
              disabled={picker.loadingMore}
              onClick={() => {
                void picker.loadMore();
              }}
            >
              {picker.loadingMore
                ? MEDIA_PICKER_CONTENT.loadingMore
                : MEDIA_PICKER_CONTENT.loadMore}
            </Button>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
