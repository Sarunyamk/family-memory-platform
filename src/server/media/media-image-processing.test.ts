import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { processImageUpload } from "./media-image-processing";

function patternPixels(width: number, height: number, channels: 3 | 4): Buffer {
  const data = Buffer.alloc(width * height * channels);
  let seed = 0x12345678;
  for (let i = 0; i < width * height; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const offset = i * channels;
    data[offset] = (seed >>> 24) & 0xff;
    data[offset + 1] = (seed >>> 16) & 0xff;
    data[offset + 2] = (seed >>> 8) & 0xff;
    if (channels === 4) data[offset + 3] = i % 7 === 0 ? 0 : 255;
  }
  return data;
}

async function makeJpeg(width: number, height: number): Promise<Buffer> {
  return sharp(patternPixels(width, height, 3), {
    raw: { width, height, channels: 3 },
  })
    .jpeg({ quality: 90 })
    .toBuffer();
}

describe("image media processing", () => {
  it("produces a bounded web primary and variants while preserving aspect ratio and stripping metadata", async () => {
    const raw = patternPixels(1400, 1000, 3);
    const input = await sharp(raw, { raw: { width: 1400, height: 1000, channels: 3 } })
      .jpeg({ quality: 95 })
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Copyright: "secret-copyright-marker" } })
      .toBuffer();

    const result = await processImageUpload(input);
    expect(result.type).toBe("image");
    expect(result.mimeType).toBe("image/jpeg");
    expect(result.width).toBeLessThanOrEqual(MEDIA_LIMITS.imagePrimaryMaxDimension);
    expect(result.height).toBeLessThanOrEqual(MEDIA_LIMITS.imagePrimaryMaxDimension);
    expect(result.primary.bytes.byteLength).toBeLessThanOrEqual(MEDIA_LIMITS.imagePrimaryMaxBytes);
    expect(result.width).toBeLessThan(result.height);
    expect(Math.abs(result.width / result.height - 1000 / 1400)).toBeLessThan(0.01);
    expect(result.primary.bytes.includes(Buffer.from("secret-copyright-marker"))).toBe(false);
    const primaryMeta = await sharp(result.primary.bytes).metadata();
    expect(primaryMeta.format).toBe("jpeg");
    expect(primaryMeta.exif).toBeUndefined();
    expect(primaryMeta.orientation).toBeUndefined();
    expect(primaryMeta.width).toBe(result.width);
    expect(primaryMeta.height).toBe(result.height);

    const thumbnail = result.variants.find((variant) => variant.kind === "thumbnail");
    const preview = result.variants.find((variant) => variant.kind === "preview");
    expect(thumbnail?.mimeType).toBe("image/jpeg");
    expect(preview?.mimeType).toBe("image/jpeg");
    expect(thumbnail?.width).toBeLessThanOrEqual(MEDIA_LIMITS.thumbnailMaxDimension);
    expect(preview?.width).toBeLessThanOrEqual(MEDIA_LIMITS.previewMaxDimension);
    expect(thumbnail?.bytes.byteLength ?? 0).toBeLessThanOrEqual(MEDIA_LIMITS.maxDerivativeBytes);
    expect(preview?.bytes.byteLength ?? 0).toBeLessThanOrEqual(MEDIA_LIMITS.maxDerivativeBytes);
  });

  it("never upscales small images and enforces the 2MB primary ceiling", async () => {
    const small = await makeJpeg(120, 80);
    const smallResult = await processImageUpload(small);
    expect(smallResult.width).toBe(120);
    expect(smallResult.height).toBe(80);
    expect(smallResult.variants.find((variant) => variant.kind === "thumbnail")?.width).toBe(120);

    const noisy = await makeJpeg(2048, 2048);
    const noisyResult = await processImageUpload(noisy);
    expect(noisyResult.primary.bytes.byteLength).toBeLessThanOrEqual(
      MEDIA_LIMITS.imagePrimaryMaxBytes,
    );
    expect(noisyResult.width).toBeLessThanOrEqual(MEDIA_LIMITS.imagePrimaryMaxDimension);
    expect(noisyResult.height).toBeLessThanOrEqual(MEDIA_LIMITS.imagePrimaryMaxDimension);
  });

  it("keeps PNG for real transparency and converts opaque RGBA to JPEG", async () => {
    const transparentRaw = Buffer.alloc(200 * 150 * 4);
    for (let i = 0; i < 200 * 150; i += 1) {
      const offset = i * 4;
      transparentRaw[offset] = 200;
      transparentRaw[offset + 1] = 40;
      transparentRaw[offset + 2] = 20;
      transparentRaw[offset + 3] = i % 10 === 0 ? 120 : 255;
    }
    const transparentPng = await sharp(transparentRaw, {
      raw: { width: 200, height: 150, channels: 4 },
    })
      .png()
      .toBuffer();
    const pngResult = await processImageUpload(transparentPng);
    expect(pngResult.mimeType).toBe("image/png");
    expect(pngResult.primary.extension).toBe("png");
    const pngMeta = await sharp(pngResult.primary.bytes).metadata();
    expect(pngMeta.format).toBe("png");
    expect(pngMeta.hasAlpha).toBe(true);
    expect(pngMeta.exif).toBeUndefined();
    const pngStats = await sharp(pngResult.primary.bytes).stats();
    expect(pngStats.channels.at(-1)?.min).toBeLessThan(255);

    const opaquePng = await sharp({
      create: { width: 80, height: 60, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 1 } },
    })
      .png()
      .toBuffer();
    const jpegResult = await processImageUpload(opaquePng);
    expect(jpegResult.mimeType).toBe("image/jpeg");
    expect(jpegResult.width).toBe(80);
    expect(jpegResult.height).toBe(60);
  });

  it("rejects unsupported, animated, oversized, and corrupt inputs", async () => {
    await expect(processImageUpload(Buffer.alloc(0))).rejects.toMatchObject({
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
    await expect(processImageUpload(Buffer.from("<svg></svg>"))).rejects.toMatchObject({
      status: 415,
    });
    await expect(processImageUpload(Buffer.from("GIF89a000000"))).rejects.toMatchObject({
      status: 415,
    });
    await expect(processImageUpload(Buffer.from("not-an-image"))).rejects.toMatchObject({
      status: 415,
    });
    await expect(
      processImageUpload(Buffer.alloc(MEDIA_LIMITS.imageInputMaxBytes + 1)),
    ).rejects.toMatchObject({ status: 413, code: "INPUT_TOO_LARGE" });

    const png = await sharp({
      create: { width: 4, height: 4, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 1 } },
    })
      .png()
      .toBuffer();
    const apng = Buffer.concat([
      png.subarray(0, 8),
      Buffer.from([0, 0, 0, 8, 0x61, 0x63, 0x54, 0x4c, 0, 0, 0, 1, 0, 0, 0, 0]),
      png.subarray(8),
    ]);
    await expect(processImageUpload(apng)).rejects.toMatchObject({
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });

    const webp = await sharp({
      create: { width: 4, height: 4, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .webp()
      .toBuffer();
    // Set VP8X animation flag if present, otherwise append a minimal ANIM chunk.
    const animatedWebp = (() => {
      const copy = Buffer.from(webp);
      const vp8xIndex = copy.indexOf(Buffer.from("VP8X", "latin1"));
      if (vp8xIndex >= 0) {
        copy[vp8xIndex + 8] = (copy[vp8xIndex + 8] ?? 0) | 0x02;
        return copy;
      }
      const animHeader = Buffer.alloc(8);
      animHeader.write("ANIM", 0, "latin1");
      animHeader.writeUInt32LE(0, 4);
      const out = Buffer.concat([copy, animHeader]);
      out.writeUInt32LE(out.length - 8, 4);
      return out;
    })();
    await expect(processImageUpload(animatedWebp)).rejects.toMatchObject({
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
  });
});
