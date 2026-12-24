import { z } from "zod";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import {
  inputTooLargeError,
  unsupportedMediaTypeError,
  validationFailedError,
} from "@/server/http/api-errors";
import { isMp4MajorBrand } from "./media-file-signature";

const ffprobeStreamSchema = z.looseObject({
  codec_type: z.string().optional(),
  codec_name: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.union([z.string(), z.number()]).optional(),
});

const ffprobeFormatSchema = z.looseObject({
  format_name: z.string().optional(),
  duration: z.union([z.string(), z.number()]).optional(),
  tags: z
    .looseObject({
      major_brand: z.string().optional(),
      compatible_brands: z.string().optional(),
    })
    .optional(),
});

const ffprobeOutputSchema = z.looseObject({
  streams: z.array(ffprobeStreamSchema),
  format: ffprobeFormatSchema,
});

export type VideoProbeResult = {
  width: number;
  height: number;
  durationSeconds: number;
  durationExactSeconds: number;
  hasAudio: boolean;
};

function parseSeconds(value: string | number | undefined): number | null {
  if (value === undefined) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Validates ffprobe JSON against the v1 MP4/H.264/AAC admission policy. Only
 * actual probe output is trusted; client MIME/extension never reaches here.
 */
export function validateVideoProbeOutput(probe: unknown): VideoProbeResult {
  const parsed = ffprobeOutputSchema.safeParse(probe);
  if (!parsed.success) throw unsupportedMediaTypeError("ไฟล์วิดีโอไม่ถูกต้องหรือไม่รองรับ");
  const { streams, format } = parsed.data;

  const unsupportedStream = streams.some(
    (stream) => stream.codec_type !== "video" && stream.codec_type !== "audio",
  );
  if (unsupportedStream) {
    throw unsupportedMediaTypeError("ไม่รองรับ subtitle/data stream ในวิดีโอ");
  }
  const videoStreams = streams.filter((stream) => stream.codec_type === "video");
  const audioStreams = streams.filter((stream) => stream.codec_type === "audio");
  if (videoStreams.length !== 1) {
    throw unsupportedMediaTypeError("วิดีโอต้องมีภาพหนึ่งช่องสัญญาณ");
  }
  if (audioStreams.length > 1) {
    throw unsupportedMediaTypeError("รองรับเสียงได้ไม่เกินหนึ่งช่องสัญญาณ");
  }
  const video = videoStreams[0];
  if (!video) throw unsupportedMediaTypeError("ไฟล์วิดีโอไม่ถูกต้อง");
  if ((video.codec_name ?? "").toLowerCase() !== "h264") {
    throw unsupportedMediaTypeError("รองรับวิดีโอเฉพาะ H.264 ใน MP4 เท่านั้น");
  }
  const audio = audioStreams[0];
  if (audio && (audio.codec_name ?? "").toLowerCase() !== "aac") {
    throw unsupportedMediaTypeError("รองรับเสียงเฉพาะ AAC ใน MP4 เท่านั้น");
  }

  const formatNames = (format.format_name ?? "").split(",");
  if (!formatNames.includes("mp4")) {
    throw unsupportedMediaTypeError("รองรับวิดีโอเฉพาะไฟล์ MP4 เท่านั้น");
  }
  const majorBrand = format.tags?.major_brand;
  if (!majorBrand || majorBrand === "qt  " || !isMp4MajorBrand(majorBrand)) {
    throw unsupportedMediaTypeError("รองรับวิดีโอเฉพาะไฟล์ MP4 เท่านั้น (ไม่รองรับ MOV)");
  }

  const durationExact = parseSeconds(format.duration) ?? parseSeconds(video.duration) ?? null;
  if (durationExact === null) {
    throw unsupportedMediaTypeError("ไม่สามารถอ่านความยาววิดีโอได้");
  }
  if (durationExact > MEDIA_LIMITS.videoMaxDurationSeconds) {
    throw validationFailedError(
      [{ field: "file", code: "duration_too_long" }],
      "วิดีโอต้องมีความยาวไม่เกิน 10 นาที",
    );
  }

  const width = video.width;
  const height = video.height;
  if (!width || !height) {
    throw unsupportedMediaTypeError("ไม่สามารถอ่านขนาดภาพวิดีโอได้");
  }
  if (width * height > MEDIA_LIMITS.videoMaxFramePixels) {
    throw inputTooLargeError("ความละเอียดวิดีโอเกินขอบเขตที่รองรับ");
  }

  return {
    width,
    height,
    durationSeconds: Math.ceil(durationExact),
    durationExactSeconds: durationExact,
    hasAudio: Boolean(audio),
  };
}
