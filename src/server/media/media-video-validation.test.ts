import { describe, expect, it } from "vitest";
import { validateVideoProbeOutput } from "./media-video-validation";

function probe(overrides?: {
  formatName?: string;
  majorBrand?: string | null;
  duration?: string | number;
  streams?: Array<Record<string, unknown>>;
}): unknown {
  const defaultStreams = [
    { codec_type: "video", codec_name: "h264", width: 1280, height: 720 },
    { codec_type: "audio", codec_name: "aac" },
  ];
  const tags: Record<string, string> = {};
  if (overrides?.majorBrand !== null) tags.major_brand = overrides?.majorBrand ?? "isom";
  return {
    format: {
      format_name: overrides?.formatName ?? "mov,mp4,m4a,3gp,3g2,mj2",
      duration: String(overrides?.duration ?? 29.97),
      tags,
    },
    streams: overrides?.streams ?? defaultStreams,
  };
}

describe("video probe validation", () => {
  it("accepts MP4 H.264 with AAC or without audio", () => {
    const withAudio = validateVideoProbeOutput(probe());
    expect(withAudio).toEqual({
      width: 1280,
      height: 720,
      durationSeconds: 30,
      durationExactSeconds: 29.97,
      hasAudio: true,
    });
    const noAudio = validateVideoProbeOutput(
      probe({
        streams: [{ codec_type: "video", codec_name: "h264", width: 640, height: 360 }],
      }),
    );
    expect(noAudio.hasAudio).toBe(false);
    expect(noAudio.durationSeconds).toBe(30);
    expect(validateVideoProbeOutput(probe({ duration: 600 })).durationSeconds).toBe(600);
  });

  it("rejects MOV, non-MP4, wrong codecs, extra streams, and invalid probes", () => {
    expect(() => validateVideoProbeOutput(probe({ majorBrand: "qt  " }))).toThrowError(
      expect.objectContaining({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" }),
    );
    expect(() => validateVideoProbeOutput(probe({ majorBrand: null }))).toThrowError(
      expect.objectContaining({ status: 415 }),
    );
    expect(() => validateVideoProbeOutput(probe({ formatName: "matroska,webm" }))).toThrowError(
      expect.objectContaining({ status: 415 }),
    );
    expect(() =>
      validateVideoProbeOutput(
        probe({
          streams: [
            { codec_type: "video", codec_name: "hevc", width: 1280, height: 720 },
            { codec_type: "audio", codec_name: "aac" },
          ],
        }),
      ),
    ).toThrowError(expect.objectContaining({ status: 415 }));
    expect(() =>
      validateVideoProbeOutput(
        probe({
          streams: [
            { codec_type: "video", codec_name: "h264", width: 1280, height: 720 },
            { codec_type: "audio", codec_name: "opus" },
          ],
        }),
      ),
    ).toThrowError(expect.objectContaining({ status: 415 }));
    expect(() =>
      validateVideoProbeOutput(
        probe({
          streams: [
            { codec_type: "video", codec_name: "h264", width: 1280, height: 720 },
            { codec_type: "subtitle", codec_name: "mov_text" },
          ],
        }),
      ),
    ).toThrowError(expect.objectContaining({ status: 415 }));
    expect(() =>
      validateVideoProbeOutput(
        probe({
          streams: [{ codec_type: "audio", codec_name: "aac" }],
        }),
      ),
    ).toThrowError(expect.objectContaining({ status: 415 }));
    expect(() => validateVideoProbeOutput({})).toThrowError(
      expect.objectContaining({ status: 415 }),
    );
  });

  it("rejects clips over 10 minutes and oversized frame bounds", () => {
    expect(() => validateVideoProbeOutput(probe({ duration: 600.5 }))).toThrowError(
      expect.objectContaining({ status: 422, code: "VALIDATION_FAILED" }),
    );
    try {
      validateVideoProbeOutput(probe({ duration: 601 }));
      throw new Error("expected duration error");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        message: "วิดีโอต้องมีความยาวไม่เกิน 10 นาที",
        fieldErrors: [{ field: "file", code: "duration_too_long" }],
      });
    }
    expect(() =>
      validateVideoProbeOutput(
        probe({
          streams: [{ codec_type: "video", codec_name: "h264", width: 8000, height: 6000 }],
        }),
      ),
    ).toThrowError(expect.objectContaining({ status: 413 }));
    expect(() =>
      validateVideoProbeOutput(
        probe({
          streams: [{ codec_type: "video", codec_name: "h264", height: 720 }],
        }),
      ),
    ).toThrowError(expect.objectContaining({ status: 415 }));
  });
});
