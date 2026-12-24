import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffmpegStatic from "ffmpeg-static";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { processVideoUpload } from "./media-video-processing";

function ffmpegBinary(): string {
  if (!ffmpegStatic) throw new Error("ffmpeg-static binary missing");
  return ffmpegStatic;
}

async function generateVideo(dir: string, name: string, args: string[]): Promise<Buffer> {
  const output = join(dir, name);
  const result = spawnSync(
    ffmpegBinary(),
    ["-hide_banner", "-loglevel", "error", "-y", ...args, output],
    {
      encoding: "utf8",
      timeout: 60_000,
      windowsHide: true,
    },
  );
  if (result.status !== 0) {
    throw new Error(`ffmpeg fixture failed: ${result.stderr.slice(0, 400)}`);
  }
  return readFile(output);
}

function ftypBuffer(): Buffer {
  const buffer = Buffer.alloc(24);
  buffer.writeUInt32BE(24, 0);
  buffer.write("ftyp", 4, "latin1");
  buffer.write("isom", 8, "latin1");
  buffer.writeUInt32BE(0, 12);
  buffer.write("mp42", 16, "latin1");
  return buffer;
}

describe("video media processing", () => {
  let tempDir = "";
  let videoWithAudio: Buffer;
  let videoNoAudio: Buffer;
  let unsupportedVideo: Buffer;

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "our-roots-video-test-"));
    videoWithAudio = await generateVideo(tempDir, "with-audio.mp4", [
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=160x120:rate=10:duration=0.6",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=440:duration=0.6",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-shortest",
      "-movflags",
      "+faststart",
    ]);
    videoNoAudio = await generateVideo(tempDir, "no-audio.mp4", [
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=160x120:rate=10:duration=0.6",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-an",
      "-movflags",
      "+faststart",
    ]);
    unsupportedVideo = await generateVideo(tempDir, "mpeg4.mp4", [
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=160x120:rate=10:duration=0.4",
      "-c:v",
      "mpeg4",
      "-an",
    ]);
  }, 120_000);

  afterAll(async () => {
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
  });

  it("validates MP4 content and produces poster/thumbnail without transcoding", async () => {
    const result = await processVideoUpload(videoWithAudio);
    expect(result.type).toBe("video");
    expect(result.mimeType).toBe("video/mp4");
    expect(result.width).toBe(160);
    expect(result.height).toBe(120);
    expect(result.durationSeconds).toBe(1);
    expect(result.primary.bytes.equals(videoWithAudio)).toBe(true);
    expect(result.primary.mimeType).toBe("video/mp4");
    expect(result.primary.extension).toBe("mp4");
    const poster = result.variants.find((variant) => variant.kind === "poster");
    const thumbnail = result.variants.find((variant) => variant.kind === "thumbnail");
    expect(poster?.mimeType).toBe("image/jpeg");
    expect(poster?.width).toBe(160);
    expect(poster?.height).toBe(120);
    expect(poster?.bytes.byteLength ?? Infinity).toBeLessThanOrEqual(
      MEDIA_LIMITS.maxDerivativeBytes,
    );
    expect(thumbnail?.width).toBe(160);
    expect(poster?.bytes.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    expect(thumbnail?.bytes.byteLength ?? Infinity).toBeLessThanOrEqual(
      MEDIA_LIMITS.maxDerivativeBytes,
    );
  }, 60_000);

  it("accepts video without audio", async () => {
    const result = await processVideoUpload(videoNoAudio);
    expect(result.type).toBe("video");
    expect(result.durationSeconds).toBe(1);
    expect(result.variants.map((variant) => variant.kind)).toEqual(["poster", "thumbnail"]);
  }, 60_000);

  it("rejects unsupported codecs, malformed MP4 headers, and non-video inputs", async () => {
    await expect(processVideoUpload(unsupportedVideo)).rejects.toMatchObject({
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
    await expect(processVideoUpload(ftypBuffer())).rejects.toMatchObject({
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
    await expect(
      processVideoUpload(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(64)])),
    ).rejects.toMatchObject({ status: 415 });
  }, 60_000);
});
