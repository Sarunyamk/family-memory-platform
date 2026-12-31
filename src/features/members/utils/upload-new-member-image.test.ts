import { afterEach, describe, expect, it, vi } from "vitest";
import { MEMBER_IMAGE_CONTENT } from "../constants/member-image-content";
import { uploadNewMemberImage } from "./upload-new-member-image";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function success(data: unknown, status = 200): Response {
  return jsonResponse({ ok: true, requestId: "req-test", data }, status);
}

function failure(code: string, message: string, status = 500): Response {
  return jsonResponse({ ok: false, requestId: "req-test", error: { code, message } }, status);
}

const baseParams = {
  familyId: "11111111-1111-4111-8111-111111111111",
  memberId: "22222222-2222-4222-8222-222222222222",
  kind: "portrait" as const,
  file: new File(["image-bytes"], "portrait.jpg", { type: "image/jpeg" }),
  consentAttestation: true,
  aiGenerated: false,
  expectedProfileRevision: 1,
};

const initData = {
  uploadId: "44444444-4444-4444-8444-444444444444",
  status: "uploading",
  purpose: "profile_portrait",
  uploadAuthorization: {
    url: "https://upload.example/put",
    method: "PUT",
    headers: { "x-upload-token": "token" },
  },
};

const readyData = {
  status: "ready",
  mediaId: "55555555-5555-4555-8555-555555555555",
  type: "image",
  purpose: "profile_portrait",
  mimeType: "image/jpeg",
  width: 100,
  height: 100,
};

function callUrl(call: unknown[]): string {
  return String(call[0]);
}

function callMethod(call: unknown[]): string {
  return String((call[1] as RequestInit).method);
}

describe("upload new member image", () => {
  it("runs initiate, PUT, complete, and attach with incrementing revision", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/media-uploads") && init?.method === "POST") return success(initData, 201);
      if (url === initData.uploadAuthorization.url) return new Response(null, { status: 200 });
      if (url.endsWith(`/media-uploads/${initData.uploadId}/complete`))
        return success(readyData, 201);
      if (
        url.endsWith("/members") ||
        url.includes(`/members/${baseParams.memberId}/images/portrait`)
      ) {
        return success({
          memberId: baseParams.memberId,
          imageKind: "portrait",
          mediaId: readyData.mediaId,
          profileRevision: 2,
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "attached",
      mediaId: readyData.mediaId,
      profileRevision: 2,
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const calls = fetchMock.mock.calls;
    expect(callUrl(calls[0] ?? [])).toBe(
      `/api/families/${baseParams.familyId}/members/${baseParams.memberId}/media-uploads`,
    );
    expect(callUrl(calls[1] ?? [])).toBe(initData.uploadAuthorization.url);
    expect(callUrl(calls[2] ?? [])).toBe(
      `/api/families/${baseParams.familyId}/media-uploads/${initData.uploadId}/complete`,
    );
    expect(callUrl(calls[3] ?? [])).toBe(
      `/api/families/${baseParams.familyId}/members/${baseParams.memberId}/images/portrait`,
    );
    expect(callMethod(calls[3] ?? [])).toBe("PUT");
    const initBody = JSON.parse(String((calls[0]?.[1] as RequestInit).body));
    expect(initBody).toMatchObject({
      purpose: "profile_portrait",
      declaredByteSize: baseParams.file.size,
      declaredMimeType: "image/jpeg",
      consentAttestation: true,
      aiGenerated: false,
    });
  });

  it("returns duplicate candidates without attaching when complete requires a choice", async () => {
    const candidates = [
      {
        mediaId: "66666666-6666-4666-8666-666666666666",
        purpose: "profile_portrait",
        width: 100,
        height: 100,
        sourceMetadata: { name: "มีอยู่แล้ว", photoDate: null },
      },
    ];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/media-uploads") && init?.method === "POST") return success(initData, 201);
      if (url === initData.uploadAuthorization.url) return new Response(null, { status: 200 });
      if (url.endsWith(`/media-uploads/${initData.uploadId}/complete`)) {
        return success(
          {
            status: "duplicate_choice_required",
            uploadId: initData.uploadId,
            purpose: "profile_portrait",
            duplicateCandidates: candidates,
          },
          200,
        );
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "duplicate",
      uploadId: initData.uploadId,
      candidates,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("rejects without a fetch when consent is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage({ ...baseParams, consentAttestation: false });
    expect(result).toEqual({
      status: "failed",
      message: MEMBER_IMAGE_CONTENT.consentRequired,
      readyMediaId: null,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("formats initiate failure with retry-after seconds and no ready media", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          ok: false,
          requestId: "req-init-fail",
          error: { code: "RATE_LIMITED", message: "เรียกใช้งานถี่เกินไป", retryAfterSeconds: 12 },
        },
        429,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "failed",
      message: "อัปโหลดรูปไม่สำเร็จ: เรียกใช้งานถี่เกินไป (ลองใหม่อีกครั้งใน 12 วินาที)",
      readyMediaId: null,
    });
  });

  it("cancels the initiated upload when the PUT fails", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/media-uploads") && init?.method === "POST") return success(initData, 201);
      if (url === initData.uploadAuthorization.url) return new Response(null, { status: 500 });
      if (url.endsWith(`/media-uploads/${initData.uploadId}`) && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "failed",
      message: `${MEMBER_IMAGE_CONTENT.uploadingErrorPrefix}${MEMBER_IMAGE_CONTENT.uploadFailedGeneric}`,
      readyMediaId: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(callMethod(fetchMock.mock.calls[2] ?? [])).toBe("DELETE");
  });

  it("cancels the upload when complete fails", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/media-uploads") && init?.method === "POST") return success(initData, 201);
      if (url === initData.uploadAuthorization.url) return new Response(null, { status: 200 });
      if (url.endsWith(`/media-uploads/${initData.uploadId}/complete`)) {
        return failure("INTERNAL_ERROR", "ประมวลผลไม่สำเร็จ", 500);
      }
      if (url.endsWith(`/media-uploads/${initData.uploadId}`) && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "failed",
      message: `${MEMBER_IMAGE_CONTENT.processingErrorPrefix}ประมวลผลไม่สำเร็จ`,
      readyMediaId: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(callMethod(fetchMock.mock.calls[3] ?? [])).toBe("DELETE");
  });

  it("keeps the ready media id when attach fails after processing", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/media-uploads") && init?.method === "POST") return success(initData, 201);
      if (url === initData.uploadAuthorization.url) return new Response(null, { status: 200 });
      if (url.endsWith(`/media-uploads/${initData.uploadId}/complete`))
        return success(readyData, 201);
      if (url.endsWith(`/members/${baseParams.memberId}/images/portrait`)) {
        return failure("FORBIDDEN", "ไม่มีสิทธิ์แก้ไขรูปโปรไฟล์", 403);
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "failed",
      message: "บันทึกรูปไม่สำเร็จ: ไม่มีสิทธิ์แก้ไขรูปโปรไฟล์",
      readyMediaId: readyData.mediaId,
    });
  });
});
