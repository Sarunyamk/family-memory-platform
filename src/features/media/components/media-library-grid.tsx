import type { MediaLibraryItemView } from "../types";
import { MediaLibraryItemCard } from "./media-library-item-card";

export type MediaLibraryGridProps = {
  familyId: string;
  items: readonly MediaLibraryItemView[];
  onOpen: (mediaId: string) => void;
};

export function MediaLibraryGrid({ familyId, items, onOpen }: MediaLibraryGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.mediaId} className="h-full">
          <MediaLibraryItemCard familyId={familyId} item={item} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
