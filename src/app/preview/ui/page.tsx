import { UiPreviewEntry } from "@/features/ui-preview/components/ui-preview-entry";
import type { PreviewSearchParams } from "@/features/ui-preview/types";

export default function PreviewRoute({
  searchParams,
}: {
  searchParams: Promise<PreviewSearchParams>;
}) {
  return <UiPreviewEntry searchParams={searchParams} />;
}
