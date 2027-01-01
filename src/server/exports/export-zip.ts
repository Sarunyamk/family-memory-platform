export type ZipEntry = {
  path: string;
  data: Uint8Array;
};

export class ZipArchiveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ZipArchiveError";
  }
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = (CRC32_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value, true);
}

function writeUint32(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value, true);
}

function validateEntryPath(path: string, seen: Set<string>): Uint8Array {
  if (path.length === 0 || path.startsWith("/") || path.includes("\\")) {
    throw new ZipArchiveError("Invalid ZIP entry path");
  }
  const segments = path.split("/");
  if (segments.some((segment) => segment.length === 0 || segment === "." || segment === "..")) {
    throw new ZipArchiveError("Invalid ZIP entry path segment");
  }
  if (seen.has(path)) throw new ZipArchiveError("Duplicate ZIP entry path");
  seen.add(path);
  return new TextEncoder().encode(path);
}

/**
 * Builds a deterministic archive using the ZIP "stored" method (no
 * compression). Entries are bounded by the caller before reaching this helper.
 */
export function buildStoredZip(entries: readonly ZipEntry[]): Uint8Array {
  if (entries.length > 0xffff) throw new ZipArchiveError("Too many ZIP entries");
  const seen = new Set<string>();
  const prepared = entries.map((entry) => {
    const name = validateEntryPath(entry.path, seen);
    if (entry.data.byteLength > 0xffffffff) {
      throw new ZipArchiveError("ZIP entry exceeds 32-bit size limit");
    }
    return { name, data: entry.data, crc: crc32(entry.data) };
  });
  let localSize = 0;
  let centralSize = 0;
  for (const entry of prepared) {
    localSize += 30 + entry.name.byteLength + entry.data.byteLength;
    centralSize += 46 + entry.name.byteLength;
    if (localSize > 0xffffffff || centralSize > 0xffffffff) {
      throw new ZipArchiveError("ZIP archive exceeds 32-bit size limit");
    }
  }
  const totalSize = localSize + centralSize + 22;
  const output = new Uint8Array(totalSize);
  const view = new DataView(output.buffer);
  const localOffsets: number[] = [];
  let offset = 0;
  for (const entry of prepared) {
    localOffsets.push(offset);
    writeUint32(view, offset, 0x04034b50);
    writeUint16(view, offset + 4, 20);
    writeUint16(view, offset + 6, 0x0800);
    writeUint16(view, offset + 8, 0);
    writeUint16(view, offset + 10, 0);
    writeUint16(view, offset + 12, 0x0021);
    writeUint32(view, offset + 14, entry.crc);
    writeUint32(view, offset + 18, entry.data.byteLength);
    writeUint32(view, offset + 22, entry.data.byteLength);
    writeUint16(view, offset + 26, entry.name.byteLength);
    writeUint16(view, offset + 28, 0);
    output.set(entry.name, offset + 30);
    output.set(entry.data, offset + 30 + entry.name.byteLength);
    offset += 30 + entry.name.byteLength + entry.data.byteLength;
  }
  const centralOffset = offset;
  prepared.forEach((entry, index) => {
    writeUint32(view, offset, 0x02014b50);
    writeUint16(view, offset + 4, 20);
    writeUint16(view, offset + 6, 20);
    writeUint16(view, offset + 8, 0x0800);
    writeUint16(view, offset + 10, 0);
    writeUint16(view, offset + 12, 0);
    writeUint16(view, offset + 14, 0x0021);
    writeUint32(view, offset + 16, entry.crc);
    writeUint32(view, offset + 20, entry.data.byteLength);
    writeUint32(view, offset + 24, entry.data.byteLength);
    writeUint16(view, offset + 28, entry.name.byteLength);
    writeUint16(view, offset + 30, 0);
    writeUint16(view, offset + 32, 0);
    writeUint16(view, offset + 34, 0);
    writeUint16(view, offset + 36, 0);
    writeUint32(view, offset + 38, 0);
    writeUint32(view, offset + 42, localOffsets[index] ?? 0);
    output.set(entry.name, offset + 46);
    offset += 46 + entry.name.byteLength;
  });
  writeUint32(view, offset, 0x06054b50);
  writeUint16(view, offset + 4, 0);
  writeUint16(view, offset + 6, 0);
  writeUint16(view, offset + 8, prepared.length);
  writeUint16(view, offset + 10, prepared.length);
  writeUint32(view, offset + 12, centralSize);
  writeUint32(view, offset + 16, centralOffset);
  writeUint16(view, offset + 20, 0);
  return output;
}
