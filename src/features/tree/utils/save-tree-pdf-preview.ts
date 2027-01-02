export type SavedTreePdfPreview = {
  blobUrl: string;
  filename: string;
};

/** Triggers the browser save dialog for the already-fetched preview blob. */
export function saveTreePdfPreview(preview: SavedTreePdfPreview | null): void {
  if (!preview) return;
  const anchor = document.createElement("a");
  anchor.href = preview.blobUrl;
  anchor.download = preview.filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
