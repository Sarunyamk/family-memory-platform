import convertHeicDefault from "heic-convert";
import sharp from "sharp";
import type { Metadata } from "sharp";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { inputTooLargeError, unsupportedMediaTypeError } from "@/server/http/api-errors";
import type { EncodedWebImage } from "./media-image-encode";
import { encodeImageToWebFormat } from "./media-image-encode";
import {
  assertStillImageContainer,
  detectMediaContainer,
  type MediaContainer,
} from "./media-file-signature";

export type ProcessedDerivative = {
  kind: "primary" | "thumbnail" | "preview" | "poster";
  bytes: Buffer;
  mimeType: EncodedWebImage["mimeType"];
  extension: EncodedWebImage["extension"];
  width: number;
  height: number;
};

export type ProcessedImageMedia = {
  type: "image";
  width: number;
  height: number;
  mimeType: EncodedWebImage["mimeType"];
  primary: ProcessedDerivative & { kind: "primary" };
  variants: Array<ProcessedDerivative & { kind: "thumbnail" | "preview" }>;
};

export type ImageProcessorDeps = {
  convertHeic?: (input: Buffer) => Promise<Buffer>;
};

async function convertHeicWithLibrary(buffer: Buffer): Promise<Buffer> {
  // heic-convert returns PNG for alpha preservation; Sharp then performs the
  // bounded resize/metadata-stripping encode.
  const converted = await convertHeicDefault({
    buffer,
    format: "PNG",
  });
  return Buffer.from(converted);
}

function assertDimensionsWithinBounds(width: number | undefined, height: number | undefined): void {
  if (!width || !height || width <= 0 || height <= 0) {
    throw unsupportedMediaTypeError("ไฟล์ภาพไม่ถูกต้อง");
  }
  if (width > MEDIA_LIMITS.maxInputDimension || height > MEDIA_LIMITS.maxInputDimension) {
    throw inputTooLargeError("ภาพมีความละเอียดสูงเกินขอบเขตที่รองรับ");
  }
  if (width * height > MEDIA_LIMITS.maxDecodedPixels) {
    throw inputTooLargeError("ภาพมีความละเอียดสูงเกินขอบเขตที่รองรับ");
  }
}

async function decodeHeic(params: {
  buffer: Buffer;
  deps?: ImageProcessorDeps;
}): Promise<{ decoded: Buffer; hasAlphaFromSource: boolean }> {
  const { buffer, deps } = params;
  let converted: Buffer;
  try {
    converted = deps?.convertHeic
      ? await deps.convertHeic(buffer)
      : await convertHeicWithLibrary(buffer);
  } catch {
    throw unsupportedMediaTypeError("ไม่สามารถแปลงไฟล์ HEIF/HEIC ได้");
  }
  if (!converted || converted.byteLength === 0) {
    throw unsupportedMediaTypeError("ไม่สามารถแปลงไฟล์ HEIF/HEIC ได้");
  }
  return { decoded: converted, hasAlphaFromSource: true };
}

/**
 * Validates actual image content (not extension/MIME), rejects animated and
 * RAW formats, applies a provisional decoded-pixel ceiling, strips metadata,
 * and produces the single web primary plus bounded thumbnail/preview variants.
 */
export async function processImageUpload(
  buffer: Buffer,
  deps?: ImageProcessorDeps,
): Promise<ProcessedImageMedia> {
  if (buffer.byteLength === 0) throw unsupportedMediaTypeError("ไฟล์ภาพว่างเปล่า");
  if (buffer.byteLength > MEDIA_LIMITS.imageInputMaxBytes) {
    throw inputTooLargeError("รูปภาพต้องมีขนาดไม่เกิน 20MB");
  }

  const container = detectMediaContainer(buffer);
  if (container !== "jpeg" && container !== "png" && container !== "webp" && container !== "heic") {
    throw unsupportedMediaTypeError("ไม่รองรับชนิดไฟล์ภาพนี้");
  }
  assertStillImageContainer(buffer, container);

  let sourceMeta: Metadata;
  try {
    sourceMeta = await sharp(buffer, {
      limitInputPixels: MEDIA_LIMITS.maxDecodedPixels,
      failOn: "error",
    }).metadata();
  } catch {
    throw unsupportedMediaTypeError("ไฟล์ภาพเสียหรือไม่รองรับ");
  }

  const expectedFormats: Record<typeof container, string[]> = {
    jpeg: ["jpeg"],
    png: ["png"],
    webp: ["webp"],
    heic: ["heif"],
  };
  if (!expectedFormats[container].includes(sourceMeta.format ?? "")) {
    throw unsupportedMediaTypeError("ชนิดไฟล์ภาพไม่ตรงกับเนื้อหา");
  }
  const mediaType = (sourceMeta as { mediaType?: string }).mediaType ?? "";
  if (container === "heic") {
    if (mediaType.includes("sequence")) {
      throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหวหรือภาพชุด HEIF");
    }
  } else if ((sourceMeta.pages ?? 1) > 1) {
    throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหวหรือภาพชุด");
  }
  if (container === "heic" && sourceMeta.compression !== "hevc") {
    throw unsupportedMediaTypeError("รองรับเฉพาะภาพนิ่ง HEIF/HEIC (HEVC)");
  }
  assertDimensionsWithinBounds(sourceMeta.width, sourceMeta.height);

  let decodedBuffer: Buffer;
  if (container === "heic") {
    const decoded = await decodeHeic({ buffer, deps });
    decodedBuffer = decoded.decoded;
  } else {
    decodedBuffer = buffer;
  }

  let decodedMeta: Metadata;
  try {
    decodedMeta = await sharp(decodedBuffer, {
      limitInputPixels: MEDIA_LIMITS.maxDecodedPixels,
      failOn: "error",
    }).metadata();
  } catch {
    throw unsupportedMediaTypeError("ไม่สามารถถอดรหัสไฟล์ภาพได้");
  }
  assertDimensionsWithinBounds(decodedMeta.width, decodedMeta.height);
  if ((decodedMeta.pages ?? 1) > 1) {
    throw unsupportedMediaTypeError("ไม่รองรับภาพเคลื่อนไหวหรือภาพชุด");
  }

  let usePng = false;
  if (decodedMeta.hasAlpha) {
    try {
      const stats = await sharp(decodedBuffer, {
        limitInputPixels: MEDIA_LIMITS.maxDecodedPixels,
        failOn: "error",
      }).stats();
      const channelCount = decodedMeta.channels ?? (decodedMeta.hasAlpha ? 4 : 3);
      const alphaStats = stats.channels[channelCount - 1];
      usePng = alphaStats !== undefined && alphaStats.min < 255;
    } catch {
      throw unsupportedMediaTypeError("ไม่สามารถตรวจสอบไฟล์ภาพได้");
    }
  }
  const format: "jpeg" | "png" = usePng ? "png" : "jpeg";

  try {
    const primary = await encodeImageToWebFormat({
      input: decodedBuffer,
      format,
      maxDimension: MEDIA_LIMITS.imagePrimaryMaxDimension,
      maxBytes: MEDIA_LIMITS.imagePrimaryMaxBytes,
    });
    const thumbnail = await encodeImageToWebFormat({
      input: decodedBuffer,
      format,
      maxDimension: MEDIA_LIMITS.thumbnailMaxDimension,
      maxBytes: MEDIA_LIMITS.maxDerivativeBytes,
    });
    const preview = await encodeImageToWebFormat({
      input: decodedBuffer,
      format,
      maxDimension: MEDIA_LIMITS.previewMaxDimension,
      maxBytes: MEDIA_LIMITS.maxDerivativeBytes,
    });
    return {
      type: "image",
      width: primary.width,
      height: primary.height,
      mimeType: primary.mimeType,
      primary: {
        kind: "primary",
        bytes: primary.bytes,
        mimeType: primary.mimeType,
        extension: primary.extension,
        width: primary.width,
        height: primary.height,
      },
      variants: [
        {
          kind: "thumbnail",
          bytes: thumbnail.bytes,
          mimeType: thumbnail.mimeType,
          extension: thumbnail.extension,
          width: thumbnail.width,
          height: thumbnail.height,
        },
        {
          kind: "preview",
          bytes: preview.bytes,
          mimeType: preview.mimeType,
          extension: preview.extension,
          width: preview.width,
          height: preview.height,
        },
      ],
    };
  } catch {
    throw inputTooLargeError("ไม่สามารถเตรียมไฟล์ภาพให้มีขนาดไม่เกิน 2MB ได้");
  }
}

export type { MediaContainer };
