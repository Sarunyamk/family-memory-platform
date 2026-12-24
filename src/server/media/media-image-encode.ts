import sharp from "sharp";
import { MEDIA_LIMITS } from "@/domain/constants/media";

export type WebImageMimeType = "image/jpeg" | "image/png";

export type EncodedWebImage = {
  bytes: Buffer;
  mimeType: WebImageMimeType;
  extension: "jpg" | "png";
  width: number;
  height: number;
};

const JPEG_QUALITY_STEPS = [86, 80, 74, 68, 62, 56, 50] as const;
const DOWNSCALE_STEPS = [1, 0.85, 0.72, 0.6, 0.5, 0.4, 0.3, 0.2] as const;

function createPipeline(input: Buffer, maxDimension: number) {
  return sharp(input, {
    limitInputPixels: MEDIA_LIMITS.maxDecodedPixels,
    failOn: "error",
  })
    .rotate()
    .resize({
      width: maxDimension,
      height: maxDimension,
      fit: "inside",
      withoutEnlargement: true,
    });
}

/**
 * Encodes a decoded image into a web derivative without cropping, upscaling,
 * or retaining metadata. Tries decreasing quality/dimensions until the byte
 * ceiling is met; throws if no bounded derivative can satisfy both limits.
 */
export async function encodeImageToWebFormat(params: {
  input: Buffer;
  format: "jpeg" | "png";
  maxDimension: number;
  maxBytes: number;
}): Promise<EncodedWebImage> {
  const { input, format, maxDimension, maxBytes } = params;

  for (const scale of DOWNSCALE_STEPS) {
    const dimension = Math.max(1, Math.floor(maxDimension * scale));
    if (format === "jpeg") {
      for (const quality of JPEG_QUALITY_STEPS) {
        const { data, info } = await createPipeline(input, dimension)
          .jpeg({ quality, mozjpeg: true, chromaSubsampling: "4:2:0" })
          .toBuffer({ resolveWithObject: true });
        if (data.byteLength <= maxBytes) {
          return {
            bytes: data,
            mimeType: "image/jpeg",
            extension: "jpg",
            width: info.width,
            height: info.height,
          };
        }
      }
      continue;
    }

    for (const palette of [false, true]) {
      const pipeline = createPipeline(input, dimension).png(
        palette
          ? { compressionLevel: 9, adaptiveFiltering: true, palette: true, quality: 90 }
          : { compressionLevel: 9, adaptiveFiltering: true, palette: false },
      );
      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
      if (data.byteLength <= maxBytes) {
        return {
          bytes: data,
          mimeType: "image/png",
          extension: "png",
          width: info.width,
          height: info.height,
        };
      }
    }
  }

  throw new Error("Unable to encode image within size and dimension limits");
}
