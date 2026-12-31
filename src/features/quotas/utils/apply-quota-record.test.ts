import { describe, expect, it } from "vitest";
import type { FamilyQuotasView } from "../types";
import { applyQuotaRecord } from "./apply-quota-record";

const view: FamilyQuotasView = {
  familyId: "11111111-1111-4111-8111-111111111111",
  userId: "22222222-2222-4222-8222-222222222222",
  quotas: [
    { feature: "boards", used: 3, ceiling: 5, remaining: 2, revision: 1 },
    { feature: "memories", used: 2, ceiling: 5, remaining: 3, revision: 4 },
    { feature: "capsules", used: 0, ceiling: 5, remaining: 5, revision: 1 },
  ],
  mediaCaps: { maxImages: 20, maxVideos: 2, maxVideoDurationSeconds: 600 },
  storage: {
    usedBytes: 0,
    reservedBytes: 0,
    pendingCleanupBytes: 0,
    ceilingBytes: 500_000_000,
    remainingBytes: 500_000_000,
    revision: 1,
  },
};

describe("applyQuotaRecord", () => {
  it("updates only the matching feature ceiling, remaining, and revision", () => {
    const next = applyQuotaRecord(view, {
      familyId: view.familyId,
      userId: view.userId,
      feature: "boards",
      ceiling: 2,
      revision: 5,
      updatedAt: "2026-12-31T00:00:00.000Z",
    });
    expect(next.quotas[0]).toEqual({
      feature: "boards",
      used: 3,
      ceiling: 2,
      remaining: 0,
      revision: 5,
    });
    expect(next.quotas[1]).toEqual(view.quotas[1]);
    expect(next.storage).toEqual(view.storage);
  });
});
