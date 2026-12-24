import { unsupportedMediaTypeError } from "@/server/http/api-errors";

export type MediaContainer =
  "jpeg" | "png" | "webp" | "heic" | "mp4" | "quicktime" | "gif" | "unknown";

const HEIC_BRANDS = new Set(["heic", "heix", "mif1", "msf1", "heif", "avif", "avis"]);
const MP4_BRANDS = new Set([
  "isom",
  "iso2",
  "iso3",
  "iso4",
  "iso5",
  "iso6",
  "mp41",
  "mp42",
  "avc1",
  "M4V ",
  "M4VH",
  "M4VP",
  "MSNV",
  "f4v ",
  "dash",
]);
const HEIC_SEQUENCE_BRANDS = new Set(["hevc", "hevx", "msf1"]);

function ascii(buffer: Buffer, start: number, end: number): string {
  return buffer.subarray(start, end).toString("latin1");
}

function readFtypBox(buffer: Buffer): { majorBrand: string; brands: string[] } | null {
  if (buffer.length < 12) return null;
  if (ascii(buffer, 4, 8) !== "ftyp") return null;
  const rawSize = buffer.readUInt32BE(0);
  const boxSize = rawSize === 0 ? buffer.length : rawSize;
  if (boxSize < 12) return null;
  const limit = Math.min(boxSize, buffer.length);
  const majorBrand = ascii(buffer, 8, 12);
  const brands: string[] = [majorBrand];
  for (let offset = 16; offset + 4 <= limit; offset += 4) {
    brands.push(ascii(buffer, offset, offset + 4));
  }
  return { majorBrand, brands };
}

export function detectMediaContainer(buffer: Buffer): MediaContainer {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (buffer.length >= 12 && ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP") {
    return "webp";
  }
  if (buffer.length >= 6 && ascii(buffer, 0, 4) === "GIF8") {
    return "gif";
  }
  const ftyp = readFtypBox(buffer);
  if (ftyp) {
    if (ftyp.majorBrand === "qt  ") return "quicktime";
    if (HEIC_BRANDS.has(ftyp.majorBrand) || ftyp.brands.some((brand) => HEIC_BRANDS.has(brand))) {
      return "heic";
    }
    if (MP4_BRANDS.has(ftyp.majorBrand) || ftyp.brands.some((brand) => MP4_BRANDS.has(brand))) {
      return "mp4";
    }
    return "mp4";
  }
  return "unknown";
}

export function classifyMediaContainer(container: MediaContainer): "image" | "video" | null {
  if (container === "jpeg" || container === "png" || container === "webp" || container === "heic") {
    return "image";
  }
  if (container === "mp4" || container === "quicktime") return "video";
  return null;
}

export function isMp4MajorBrand(brand: string): boolean {
  return MP4_BRANDS.has(brand);
}

/**
 * Rejects animation containers before decode so APNG/animated WebP cannot
 * slip through as still images. Malformed headers are rejected rather than
 * passed to a decoder.
 */
export function assertStillImageContainer(buffer: Buffer, container: MediaContainer): void {
  if (container === "png") {
    let offset = 8;
    if (buffer.length < 8) throw unsupportedMediaTypeError("ไฟล์ภาพไม่สมบูรณ์");
    while (offset + 8 <= buffer.length) {
      const length = buffer.readUInt32BE(offset);
      const type = ascii(buffer, offset + 4, offset + 8);
      if (type === "acTL") throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหว (APNG)");
      if (type === "IEND") return;
      const next = offset + 12 + length;
      if (length > buffer.length || next <= offset) break;
      offset = next;
    }
    return;
  }
  if (container === "webp") {
    if (buffer.length < 16) throw unsupportedMediaTypeError("ไฟล์ภาพไม่สมบูรณ์");
    const riffSize = buffer.readUInt32LE(4) + 8;
    const limit = Math.min(buffer.length, riffSize);
    let offset = 12;
    while (offset + 8 <= limit) {
      const fourcc = ascii(buffer, offset, offset + 4);
      const size = buffer.readUInt32LE(offset + 4);
      const dataStart = offset + 8;
      if (fourcc === "ANIM" || fourcc === "ANMF") {
        throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหว (animated WebP)");
      }
      if (fourcc === "VP8X" && dataStart < limit) {
        const flags = buffer[dataStart] ?? 0;
        if ((flags & 0x02) !== 0) {
          throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหว (animated WebP)");
        }
      }
      const next = dataStart + size + (size % 2);
      if (size > buffer.length || next <= offset) break;
      offset = next;
    }
    return;
  }
  if (container === "heic") {
    const ftyp = readFtypBox(buffer);
    if (!ftyp) throw unsupportedMediaTypeError("ไฟล์ภาพไม่สมบูรณ์");
    if (HEIC_SEQUENCE_BRANDS.has(ftyp.majorBrand)) {
      throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหวหรือภาพชุด HEIF");
    }
  }
}
