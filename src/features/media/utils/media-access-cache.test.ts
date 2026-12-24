import { afterEach, describe, expect, it, vi } from "vitest";
import { clearMediaAccessCacheForTests, loadMediaAccessUrl } from "./media-access-cache";

afterEach(() => {
  clearMediaAccessCacheForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("media access cache", () => {
  it("deduplicates concurrent signed-URL requests and caches until near expiry", async () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        ok: true,
        requestId: "req-1",
        data: { url: "https://signed.example/thumb", expiresAt: future },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([
      loadMediaAccessUrl({ familyId: "f1", mediaId: "m1", variant: "thumbnail" }),
      loadMediaAccessUrl({ familyId: "f1", mediaId: "m1", variant: "thumbnail" }),
    ]);
    const c = await loadMediaAccessUrl({
      familyId: "f1",
      mediaId: "m1",
      variant: "thumbnail",
    });
    expect(a).toBe("https://signed.example/thumb");
    expect(b).toBe(a);
    expect(c).toBe(a);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/families/f1/media/m1/access");
  });

  it("never caches failures and returns null for the caller fallback", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          ok: false,
          requestId: "req-2",
          error: { code: "NOT_FOUND_OR_NO_ACCESS", message: "not found" },
        },
        404,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(
      await loadMediaAccessUrl({ familyId: "f1", mediaId: "m1", variant: "thumbnail" }),
    ).toBeNull();
    expect(
      await loadMediaAccessUrl({ familyId: "f1", mediaId: "m1", variant: "thumbnail" }),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
