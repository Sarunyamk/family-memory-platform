import { describe, expect, it } from "vitest";
import { buildStoredZip, crc32, ZipArchiveError, type ZipEntry } from "./export-zip";

function readZipEntries(bytes: Uint8Array): Array<{ path: string; data: Uint8Array; crc: number }> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = bytes.byteLength - 22;
  expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralOffset = view.getUint32(eocdOffset + 16, true);
  const entries: Array<{ path: string; data: Uint8Array; crc: number }> = [];
  let offset = centralOffset;
  for (let index = 0; index < totalEntries; index += 1) {
    expect(view.getUint32(offset, true)).toBe(0x02014b50);
    const crc = view.getUint32(offset + 16, true);
    const size = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = new TextDecoder().decode(bytes.slice(offset + 46, offset + 46 + nameLength));
    expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const data = bytes.slice(dataStart, dataStart + size);
    entries.push({ path: name, data, crc });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

describe("buildStoredZip", () => {
  it("builds a readable stored ZIP archive with UTF-8 names and valid CRC32", () => {
    const encoder = new TextEncoder();
    const entries: ZipEntry[] = [
      { path: "manifest.json", data: encoder.encode('{"ok":true}') },
      { path: "media/สื่อ-1.txt", data: encoder.encode("hello export") },
    ];
    const archive = buildStoredZip(entries);
    const parsed = readZipEntries(archive);
    expect(parsed.map((entry) => entry.path)).toEqual(["manifest.json", "media/สื่อ-1.txt"]);
    expect(new TextDecoder().decode(parsed[0]?.data)).toBe('{"ok":true}');
    expect(new TextDecoder().decode(parsed[1]?.data)).toBe("hello export");
    expect(parsed[1]?.crc).toBe(crc32(encoder.encode("hello export")));
  });

  it("rejects duplicate, traversal, and absolute ZIP entry paths", () => {
    const data = new Uint8Array([1]);
    expect(() => buildStoredZip([{ path: "/abs", data }])).toThrow(ZipArchiveError);
    expect(() => buildStoredZip([{ path: "../escape", data }])).toThrow(ZipArchiveError);
    expect(() => buildStoredZip([{ path: "media\\x", data }])).toThrow(ZipArchiveError);
    expect(() =>
      buildStoredZip([
        { path: "a.txt", data },
        { path: "a.txt", data },
      ]),
    ).toThrow(ZipArchiveError);
  });
});
