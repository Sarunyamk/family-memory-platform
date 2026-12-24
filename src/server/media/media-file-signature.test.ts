import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  assertStillImageContainer,
  classifyMediaContainer,
  detectMediaContainer,
  isMp4MajorBrand,
} from "./media-file-signature";

function riffWebp(flags: number): Buffer {
  const chunks: Buffer[] = [];
  const vp8xData = Buffer.from([flags, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const vp8xHeader = Buffer.alloc(8);
  vp8xHeader.write("VP8X", 0, "latin1");
  vp8xHeader.writeUInt32LE(vp8xData.length, 4);
  chunks.push(vp8xHeader, vp8xData);
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write("RIFF", 0, "latin1");
  header.writeUInt32LE(body.length + 4, 4);
  header.write("WEBP", 8, "latin1");
  return Buffer.concat([header, body]);
}

function ftypBuffer(majorBrand: string, compatibleBrands: string[]): Buffer {
  const brands = [majorBrand, ...compatibleBrands];
  const boxSize = 16 + compatibleBrands.length * 4;
  const buffer = Buffer.alloc(boxSize);
  buffer.writeUInt32BE(boxSize, 0);
  buffer.write("ftyp", 4, "latin1");
  buffer.write(majorBrand, 8, "latin1");
  buffer.writeUInt32BE(0, 12);
  for (const [index, brand] of brands.entries()) {
    if (index === 0) continue;
    buffer.write(brand, 16 + (index - 1) * 4, "latin1");
  }
  return buffer;
}

function apngBuffer(): Buffer {
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const acTL = Buffer.alloc(8 + 8);
  acTL.writeUInt32BE(8, 0);
  acTL.write("acTL", 4, "latin1");
  return Buffer.concat([pngSignature, acTL]);
}

describe("media file signature and animation guards", () => {
  it("classifies accepted containers from bytes", async () => {
    const png = await sharp({
      create: { width: 2, height: 2, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 1 } },
    })
      .png()
      .toBuffer();
    const jpeg = await sharp({
      create: { width: 2, height: 2, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .jpeg()
      .toBuffer();
    const webp = await sharp({
      create: { width: 2, height: 2, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .webp()
      .toBuffer();
    expect(detectMediaContainer(png)).toBe("png");
    expect(detectMediaContainer(jpeg)).toBe("jpeg");
    expect(detectMediaContainer(webp)).toBe("webp");
    expect(detectMediaContainer(ftypBuffer("mif1", ["heic", "hevc"]))).toBe("heic");
    expect(detectMediaContainer(ftypBuffer("isom", ["mp42"]))).toBe("mp4");
    expect(detectMediaContainer(ftypBuffer("qt  ", ["qt  "]))).toBe("quicktime");
    expect(detectMediaContainer(Buffer.from("GIF89a"))).toBe("gif");
    expect(detectMediaContainer(Buffer.from("not-media"))).toBe("unknown");
    expect(classifyMediaContainer("heic")).toBe("image");
    expect(classifyMediaContainer("quicktime")).toBe("video");
    expect(classifyMediaContainer("gif")).toBeNull();
    expect(isMp4MajorBrand("isom")).toBe(true);
    expect(isMp4MajorBrand("qt  ")).toBe(false);
  });

  it("rejects APNG, animated WebP, and HEIF sequences before decode", async () => {
    expect(() => assertStillImageContainer(apngBuffer(), "png")).toThrowError(
      expect.objectContaining({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" }),
    );
    expect(() => assertStillImageContainer(riffWebp(0x02), "webp")).toThrowError(
      expect.objectContaining({ status: 415 }),
    );
    expect(() => assertStillImageContainer(riffWebp(0x00), "webp")).not.toThrow();
    const sequence = ftypBuffer("hevc", ["hevc"]);
    expect(() => assertStillImageContainer(sequence, "heic")).toThrowError(
      expect.objectContaining({ status: 415 }),
    );
    const still = ftypBuffer("mif1", ["heic", "hevc"]);
    expect(() => assertStillImageContainer(still, "heic")).not.toThrow();
  });
});
