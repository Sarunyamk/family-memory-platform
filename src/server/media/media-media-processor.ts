import {
  MEDIA_LIMITS,
  isMediaTypeAllowedForPurpose,
  type MediaPurpose,
} from "@/domain/constants/media";
import { inputTooLargeError, unsupportedMediaTypeError } from "@/server/http/api-errors";
import { classifyMediaContainer, detectMediaContainer } from "./media-file-signature";
import {
  processImageUpload,
  type ImageProcessorDeps,
  type ProcessedImageMedia,
} from "./media-image-processing";
import { processVideoUpload, type ProcessedVideoMedia } from "./media-video-processing";

export type ProcessedMedia = ProcessedImageMedia | ProcessedVideoMedia;

export type MediaProcessorDeps = {
  image?: ImageProcessorDeps;
};

/**
 * Content-first dispatcher: sniffs magic/container bytes, enforces the input
 * byte ceiling and purpose/type policy, then routes to Sharp or FFmpeg.
 */
export async function processMediaBuffer(params: {
  buffer: Buffer;
  purpose: MediaPurpose;
  deps?: MediaProcessorDeps;
}): Promise<ProcessedMedia> {
  const { buffer, purpose, deps } = params;
  if (buffer.byteLength === 0) throw unsupportedMediaTypeError("ไฟล์ว่างเปล่า");
  const container = detectMediaContainer(buffer);
  const type = classifyMediaContainer(container);
  if (!type) throw unsupportedMediaTypeError("ไม่รองรับชนิดไฟล์นี้");

  if (type === "image" && buffer.byteLength > MEDIA_LIMITS.imageInputMaxBytes) {
    throw inputTooLargeError("รูปภาพต้องมีขนาดไม่เกิน 20MB");
  }
  if (type === "video" && buffer.byteLength > MEDIA_LIMITS.videoInputMaxBytes) {
    throw inputTooLargeError("วิดีโอต้องมีขนาดไม่เกิน 100MB");
  }
  if (!isMediaTypeAllowedForPurpose(purpose, type)) {
    throw unsupportedMediaTypeError(
      type === "video" ? "ไม่รองรับวิดีโอในพื้นที่ใช้งานนี้" : "ไม่รองรับรูปภาพในพื้นที่ใช้งานนี้",
    );
  }
  if (type === "image") return processImageUpload(buffer, deps?.image);
  return processVideoUpload(buffer);
}
