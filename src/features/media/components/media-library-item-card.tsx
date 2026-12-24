import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MEDIA_LIBRARY_CONTENT } from "../constants/media-library-content";
import type { MediaLibraryItemView } from "../types";
import { MediaImage } from "./media-image";

function LibraryPlaceholder() {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale/70 font-serif text-h2 font-semibold text-primary/80"
    >
      รูป
    </span>
  );
}

export type MediaLibraryItemCardProps = {
  familyId: string;
  item: MediaLibraryItemView;
  onOpen: (mediaId: string) => void;
};

/** One library card: visible thumbnail or hidden placeholder, plus manage action. */
export function MediaLibraryItemCard({ familyId, item, onOpen }: MediaLibraryItemCardProps) {
  const title = item.sourceMetadata.name ?? MEDIA_LIBRARY_CONTENT.itemUntitled;
  const canShowThumbnail = item.visibility === "visible" && !item.consentHold;
  const detailButtonLabel = `${MEDIA_LIBRARY_CONTENT.openDetailLabelPrefix}: ${title}`;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-gold-soft/70 bg-surface/95 shadow-soft">
      <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-gold-soft/60 bg-gold-pale/60">
        {canShowThumbnail ? (
          <MediaImage
            familyId={familyId}
            mediaId={item.mediaId}
            variant="thumbnail"
            alt={title}
            className="h-full w-full object-cover"
            fallback={<LibraryPlaceholder />}
          />
        ) : (
          <div className="grid h-full w-full place-items-center p-4 text-center text-meta font-medium text-muted">
            {MEDIA_LIBRARY_CONTENT.itemHiddenNoPreview}
          </div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {item.visibility === "hidden" ? (
            <Badge tone="neutral">{MEDIA_LIBRARY_CONTENT.itemHiddenBadge}</Badge>
          ) : null}
          {item.consentHold ? (
            <Badge tone="warning">{MEDIA_LIBRARY_CONTENT.itemConsentHoldBadge}</Badge>
          ) : null}
          {item.uploadedByMe ? (
            <Badge tone="primary">{MEDIA_LIBRARY_CONTENT.itemUploadedByMe}</Badge>
          ) : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="line-clamp-2 font-serif text-label font-semibold text-foreground">
            {title}
          </h3>
          {item.sourceMetadata.photoDate ? (
            <p className="text-meta text-muted">{item.sourceMetadata.photoDate}</p>
          ) : (
            <p className="text-meta text-muted">{MEDIA_LIBRARY_CONTENT.itemUntitledDescription}</p>
          )}
        </div>
        <Button
          type="button"
          variant="secondary"
          className="mt-auto w-full"
          onClick={() => onOpen(item.mediaId)}
          aria-label={detailButtonLabel}
        >
          {MEDIA_LIBRARY_CONTENT.openDetailLabelPrefix}
        </Button>
      </div>
    </article>
  );
}
