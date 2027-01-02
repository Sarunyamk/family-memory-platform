import fs from "node:fs";
import path from "node:path";

const TREE_PDF_FONT_RELATIVE_PATH = path.join(
  "src",
  "assets",
  "fonts",
  "noto-sans-thai-variable.ttf",
);

let cachedFontBytes: Uint8Array | null = null;

/**
 * Loads the self-hosted Noto Sans Thai variable font (SIL OFL 1.1) once per
 * server process for PDF embedding/subsetting. Runtime deployments must keep
 * the font asset reachable from the app working directory.
 */
export function loadTreePdfFontBytes(): Uint8Array {
  if (cachedFontBytes) return cachedFontBytes;
  const fontPath = path.join(process.cwd(), TREE_PDF_FONT_RELATIVE_PATH);
  const buffer = fs.readFileSync(fontPath);
  cachedFontBytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  return cachedFontBytes;
}
