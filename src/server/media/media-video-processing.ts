import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffprobeInstaller from "@ffprobe-installer/ffprobe";
import ffmpegStatic from "ffmpeg-static";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { getMediaToolEnv } from "@/server/env";
import {
  inputTooLargeError,
  serviceUnavailableError,
  unsupportedMediaTypeError,
} from "@/server/http/api-errors";
import type { EncodedWebImage } from "./media-image-encode";
import { encodeImageToWebFormat } from "./media-image-encode";
import { detectMediaContainer } from "./media-file-signature";
import { validateVideoProbeOutput } from "./media-video-validation";

export type ProcessedVideoDerivative = {
  kind: "primary" | "poster" | "thumbnail";
  bytes: Buffer;
  mimeType: "video/mp4" | "image/jpeg";
  extension: "mp4" | "jpg";
  width: number;
  height: number;
};

export type ProcessedVideoMedia = {
  type: "video";
  width: number;
  height: number;
  durationSeconds: number;
  mimeType: "video/mp4";
  primary: ProcessedVideoDerivative & { kind: "primary"; mimeType: "video/mp4"; extension: "mp4" };
  variants: Array<
    ProcessedVideoDerivative & {
      kind: "poster" | "thumbnail";
      mimeType: "image/jpeg";
      extension: "jpg";
    }
  >;
};

type CommandResult = { stdout: Buffer; stderr: Buffer };

function runCommand(params: {
  binary: string;
  args: string[];
  timeoutMs: number;
  maxStdoutBytes: number;
  maxStderrBytes?: number;
}): Promise<CommandResult> {
  const maxStderrBytes = params.maxStderrBytes ?? 64 * 1024;
  return new Promise((resolve, reject) => {
    const child = spawn(params.binary, params.args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let settled = false;

    const finish = (error: Error | null, result?: CommandResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else if (result) resolve(result);
    };

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish(new Error("Media command timed out"));
    }, params.timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutBytes += chunk.byteLength;
      if (stdoutBytes > params.maxStdoutBytes) {
        child.kill("SIGKILL");
        finish(new Error("Media command output exceeded limit"));
        return;
      }
      stdoutChunks.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderrBytes >= maxStderrBytes) return;
      stderrBytes += chunk.byteLength;
      stderrChunks.push(chunk);
    });
    child.on("error", () => finish(new Error("Unable to start media command")));
    child.on("close", (code) => {
      if (settled) return;
      const stdout = Buffer.concat(stdoutChunks);
      const stderr = Buffer.concat(stderrChunks);
      if (code !== 0) {
        finish(new Error("Media command failed"));
        return;
      }
      finish(null, { stdout, stderr });
    });
  });
}

function resolveToolPaths(): { ffmpeg: string; ffprobe: string } {
  const env = getMediaToolEnv();
  const ffmpeg = env.FFMPEG_PATH ?? ffmpegStatic;
  const ffprobe = env.FFPROBE_PATH ?? ffprobeInstaller.path;
  if (!ffmpeg || !ffprobe) throw serviceUnavailableError();
  return { ffmpeg, ffprobe };
}

async function readVideoProbe(filePath: string, ffprobePath: string): Promise<unknown> {
  try {
    const result = await runCommand({
      binary: ffprobePath,
      args: ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", filePath],
      timeoutMs: 20_000,
      maxStdoutBytes: 1024 * 1024,
    });
    return JSON.parse(result.stdout.toString("utf8")) as unknown;
  } catch {
    throw unsupportedMediaTypeError("ไฟล์วิดีโอเสียหรือไม่รองรับ MP4 (H.264)");
  }
}

async function extractPosterFrame(params: {
  ffmpegPath: string;
  filePath: string;
  seekSeconds: string;
}): Promise<Buffer> {
  try {
    const result = await runCommand({
      binary: params.ffmpegPath,
      args: [
        "-hide_banner",
        "-loglevel",
        "error",
        "-xerror",
        "-ss",
        params.seekSeconds,
        "-i",
        params.filePath,
        "-map",
        "0:v:0",
        "-frames:v",
        "1",
        "-vf",
        "scale='min(1280,iw)':-2",
        "-q:v",
        "4",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "pipe:1",
      ],
      timeoutMs: 60_000,
      maxStdoutBytes: 10 * 1024 * 1024,
    });
    if (result.stdout.byteLength === 0) throw new Error("Empty poster frame");
    return result.stdout;
  } catch {
    throw unsupportedMediaTypeError("ไม่สามารถอ่านภาพวิดีโอหรือสร้าง poster ได้");
  }
}

/**
 * Validates MP4/H.264/(AAC) via ffprobe, then extracts a bounded poster frame
 * via ffmpeg. The accepted MP4 is stored as the primary without transcoding,
 * trimming, or audio replacement; no raw fallback is retained.
 */
export async function processVideoUpload(buffer: Buffer): Promise<ProcessedVideoMedia> {
  if (buffer.byteLength === 0) throw unsupportedMediaTypeError("ไฟล์วิดีโอว่างเปล่า");
  if (buffer.byteLength > MEDIA_LIMITS.videoInputMaxBytes) {
    throw inputTooLargeError("วิดีโอต้องมีขนาดไม่เกิน 100MB");
  }
  const container = detectMediaContainer(buffer);
  if (container === "quicktime") {
    throw unsupportedMediaTypeError("รองรับวิดีโอเฉพาะไฟล์ MP4 เท่านั้น (ไม่รองรับ MOV)");
  }
  if (container !== "mp4") {
    throw unsupportedMediaTypeError("รองรับวิดีโอเฉพาะไฟล์ MP4 (H.264) เท่านั้น");
  }

  const { ffmpeg, ffprobe } = resolveToolPaths();
  let tempDir: string | null = null;
  try {
    tempDir = await mkdtemp(join(tmpdir(), "our-roots-media-"));
    const filePath = join(tempDir, "input.mp4");
    await writeFile(filePath, buffer, { mode: 0o600 });

    const probe = await readVideoProbe(filePath, ffprobe);
    const metadata = validateVideoProbeOutput(probe);
    const seekSeconds = metadata.durationExactSeconds > 1 ? "1" : "0";
    const posterFrame = await extractPosterFrame({ ffmpegPath: ffmpeg, filePath, seekSeconds });

    let poster: EncodedWebImage;
    let thumbnail: EncodedWebImage;
    try {
      poster = await encodeImageToWebFormat({
        input: posterFrame,
        format: "jpeg",
        maxDimension: MEDIA_LIMITS.posterMaxDimension,
        maxBytes: MEDIA_LIMITS.maxDerivativeBytes,
      });
      thumbnail = await encodeImageToWebFormat({
        input: posterFrame,
        format: "jpeg",
        maxDimension: MEDIA_LIMITS.thumbnailMaxDimension,
        maxBytes: MEDIA_LIMITS.maxDerivativeBytes,
      });
    } catch {
      throw unsupportedMediaTypeError("ไม่สามารถเตรียมภาพ poster ของวิดีโอได้");
    }
    if (
      poster.mimeType !== "image/jpeg" ||
      poster.extension !== "jpg" ||
      thumbnail.mimeType !== "image/jpeg" ||
      thumbnail.extension !== "jpg"
    ) {
      throw unsupportedMediaTypeError("ไม่สามารถเตรียมภาพ poster ของวิดีโอได้");
    }

    return {
      type: "video",
      width: metadata.width,
      height: metadata.height,
      durationSeconds: metadata.durationSeconds,
      mimeType: "video/mp4",
      primary: {
        kind: "primary",
        bytes: buffer,
        mimeType: "video/mp4",
        extension: "mp4",
        width: metadata.width,
        height: metadata.height,
      },
      variants: [
        {
          kind: "poster",
          bytes: poster.bytes,
          mimeType: poster.mimeType,
          extension: poster.extension,
          width: poster.width,
          height: poster.height,
        },
        {
          kind: "thumbnail",
          bytes: thumbnail.bytes,
          mimeType: thumbnail.mimeType,
          extension: thumbnail.extension,
          width: thumbnail.width,
          height: thumbnail.height,
        },
      ],
    };
  } finally {
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}
