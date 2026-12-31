import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveNewMemberImageDuplicate } from "./resolve-new-member-image-duplicate";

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

function failure(code: string, message: string, status = 409): Response {
  return jsonResponse({ ok: false, requestId: "req-test", error: { code, message } }, status);
}

const baseParams = {
  familyId: "11111111-1111-4111-8111-111111111111",
  memberId: "22222222-2222-4222-8222-222222222222",
  kind: "portrait" as const,
  uploadId: "44444444-4444-4444-8444-444444444444",
  input: {
    choice: "use_existing" as const,
    existingMediaId: "66666666-6666-4666-8666-666666666666",
  },
  expectedProfileRevision: 1,
};

describe("resolve new member image duplicate", () => {
  it("resolves use_existing then attaches the chosen media", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/media-uploads/${baseParams.uploadId}/duplicate-choice`)) {
        return success({
          choice: "use_existing",
          status: "ready",
          mediaId: baseParams.input.existingMediaId,
          type: "image",
          purpose: "profile_portrait",
          mimeType: "image/jpeg",
          width: 100,
          height: 100,
        });
      }
      if (
        url.endsWith(`/members/${baseParams.memberId}/images/portrait`) &&
        init?.method === "PUT"
      ) {
        return success({
          memberId: baseParams.memberId,
          imageKind: "portrait",
          mediaId: baseParams.input.existingMediaId,
          profileRevision: 2,
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveNewMemberImageDuplicate(baseParams);
    expect(result).toEqual({
      status: "attached",
      mediaId: baseParams.input.existingMediaId,
      profileRevision: 2,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const choiceBody = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(choiceBody).toEqual({
      choice: "use_existing",
      existingMediaId: baseParams.input.existingMediaId,
    });
  });

  it("resolves upload_new and attaches the newly created media", async () => {
    const newMediaId = "77777777-7777-4777-8777-777777777777";
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/media-uploads/${baseParams.uploadId}/duplicate-choice`)) {
        return success({
          choice: "upload_new",
          status: "ready",
          mediaId: newMediaId,
          type: "image",
          purpose: "profile_card_image",
          mimeType: "image/jpeg",
          width: 100,
          height: 100,
        });
      }
      if (
        url.endsWith(`/members/${baseParams.memberId}/images/cardImage`) &&
        init?.method === "PUT"
      ) {
        return success({
          memberId: baseParams.memberId,
          imageKind: "cardImage",
          mediaId: newMediaId,
          profileRevision: 2,
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveNewMemberImageDuplicate({
      ...baseParams,
      kind: "cardImage",
      input: { choice: "upload_new" },
    });
    expect(result).toEqual({ status: "attached", mediaId: newMediaId, profileRevision: 2 });
    const choiceBody = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(choiceBody).toEqual({ choice: "upload_new" });
  });

  it("stays unresolved when duplicate choice fails, leaving the choice retryable", async () => {
    const fetchMock = vi.fn().mockResolvedValue(failure("REVISION_CONFLICT", "ข้อมูลเปลี่ยนไปแล้ว"));
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveNewMemberImageDuplicate(baseParams);
    expect(result).toEqual({
      status: "unresolved",
      message: "บันทึกรูปไม่สำเร็จ: ข้อมูลเปลี่ยนไปแล้ว",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns readyMediaId when attach fails after the duplicate choice", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(`/media-uploads/${baseParams.uploadId}/duplicate-choice`)) {
        return success({
          choice: "use_existing",
          status: "ready",
          mediaId: baseParams.input.existingMediaId,
          type: "image",
          purpose: "profile_portrait",
          mimeType: "image/jpeg",
          width: 100,
          height: 100,
        });
      }
      if (
        url.endsWith(`/members/${baseParams.memberId}/images/portrait`) &&
        init?.method === "PUT"
      ) {
        return failure("FORBIDDEN", "ไม่มีสิทธิ์แก้ไขรูปโปรไฟล์", 403);
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await resolveNewMemberImageDuplicate(baseParams);
    expect(result).toEqual({
      status: "failed",
      message: "บันทึกรูปไม่สำเร็จ: ไม่มีสิทธิ์แก้ไขรูปโปรไฟล์",
      readyMediaId: baseParams.input.existingMediaId,
    });
  });
});
