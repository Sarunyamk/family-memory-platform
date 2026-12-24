import { UiPreviewPage } from "./ui-preview-page";
import type { PreviewSearchParams } from "@/features/ui-preview/types";
import { resolvePreviewActiveNav } from "@/features/ui-preview/utils/resolve-preview-active-nav";

export type UiPreviewEntryProps = {
  searchParams: Promise<PreviewSearchParams>;
};

export async function UiPreviewEntry({ searchParams }: UiPreviewEntryProps) {
  return <UiPreviewPage activeNav={resolvePreviewActiveNav(await searchParams)} />;
}
