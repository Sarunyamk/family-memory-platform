import { isUuid } from "@/lib/validation/is-uuid";

const TREE_PDF_PREVIEW_STORAGE_PREFIX = "our-roots:tree-pdf-preview:";

function previewStorageKey(familyId: string): string {
  return `${TREE_PDF_PREVIEW_STORAGE_PREFIX}${familyId}`;
}

/** Reads the tab-scoped tree PDF export id that may still be resumable. */
export function readStoredTreePdfExportId(familyId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(previewStorageKey(familyId));
    if (!raw || !isUuid(raw)) return null;
    return raw;
  } catch {
    return null;
  }
}

/** Remembers only the opaque export id for this Family/Tab; no PDF bytes are stored. */
export function storeTreePdfExportId(params: { familyId: string; exportId: string }): void {
  if (typeof window === "undefined" || !isUuid(params.exportId)) return;
  try {
    window.sessionStorage.setItem(previewStorageKey(params.familyId), params.exportId);
  } catch {
    // Storage can be unavailable; the preview still works for the current view.
  }
}

export function clearStoredTreePdfExportId(familyId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(previewStorageKey(familyId));
  } catch {
    // Storage can be unavailable; there is nothing else to clean up.
  }
}
