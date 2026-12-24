import { afterEach, describe, expect, it, vi } from "vitest";
import { requestSetTreeRoot } from "./request-set-tree-root";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

function mockOkResponse() {
  return new Response(
    JSON.stringify({
      ok: true,
      requestId: "req-test",
      data: {
        scope: "group",
        familyId: "family-1",
        groupId: "group-1",
        memberIds: ["m1"],
        treeRevision: 3,
      },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("requestSetTreeRoot", () => {
  it("calls the family root endpoint when no group is selected", async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockOkResponse());
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const result = await requestSetTreeRoot({
      familyId: "family-1",
      memberIds: ["m1"],
      expectedTreeRevision: 2,
      idempotencyKey: "idem-key-1234567890abcd",
    });
    expect(result.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/families/family-1/tree/root");
    expect(init.method).toBe("PUT");
    expect(new Headers(init.headers).get("Idempotency-Key")).toBe("idem-key-1234567890abcd");
    expect(JSON.parse(String(init.body))).toEqual({
      memberIds: ["m1"],
      expectedTreeRevision: 2,
    });
  });

  it("calls the group-scoped root endpoint for a group branch", async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockOkResponse());
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const result = await requestSetTreeRoot({
      familyId: "family-1",
      groupId: "group-1",
      memberIds: ["m1", "m2"],
      expectedTreeRevision: 2,
      idempotencyKey: "idem-key-1234567890abcd",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.scope).toBe("group");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/families/family-1/groups/group-1/tree/root");
    expect(init.credentials).toBe("same-origin");
    expect(JSON.parse(String(init.body))).toEqual({
      memberIds: ["m1", "m2"],
      expectedTreeRevision: 2,
    });
  });
});
