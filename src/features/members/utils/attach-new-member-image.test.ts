import { afterEach, describe, expect, it, vi } from "vitest";
import { attachNewMemberImage } from "./attach-new-member-image";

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

const baseParams = {
  familyId: "11111111-1111-4111-8111-111111111111",
  memberId: "22222222-2222-4222-8222-222222222222",
  kind: "portrait" as const,
  mediaId: "33333333-3333-4333-8333-333333333333",
  expectedProfileRevision: 1,
};

describe("attach new member image", () => {
  it("attaches ready media with the expected profile revision", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        ok: true,
        requestId: "req-attach",
        data: {
          memberId: baseParams.memberId,
          imageKind: "portrait",
          mediaId: baseParams.mediaId,
          profileRevision: 2,
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await attachNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "attached",
      mediaId: baseParams.mediaId,
      profileRevision: 2,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `/api/families/${baseParams.familyId}/members/${baseParams.memberId}/images/portrait`,
    );
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({
      mediaId: baseParams.mediaId,
      expectedProfileRevision: 1,
    });
  });

  it("keeps the ready media id when attaching fails so retry can re-attach", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          ok: false,
          requestId: "req-attach-fail",
          error: { code: "FORBIDDEN", message: "ไม่มีสิทธิ์แก้ไขรูปโปรไฟล์" },
        },
        403,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await attachNewMemberImage(baseParams);
    expect(result).toEqual({
      status: "failed",
      message: "บันทึกรูปไม่สำเร็จ: ไม่มีสิทธิ์แก้ไขรูปโปรไฟล์",
      readyMediaId: baseParams.mediaId,
    });
  });
});
