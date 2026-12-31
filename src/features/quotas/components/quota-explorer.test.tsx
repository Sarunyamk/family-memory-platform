import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FamilyQuotasView, QuotaRequestListData, StoragePoolView } from "../types";
import { QuotaExplorer } from "./quota-explorer";

const familyId = "11111111-1111-4111-8111-111111111111";
const actorId = "22222222-2222-4222-8222-222222222222";
const otherUserId = "33333333-3333-4333-8333-333333333333";

const ownQuotas: FamilyQuotasView = {
  familyId,
  userId: actorId,
  quotas: [
    { feature: "boards", used: 1, ceiling: 5, remaining: 4, revision: 1 },
    { feature: "memories", used: 5, ceiling: 5, remaining: 0, revision: 2 },
    { feature: "capsules", used: 0, ceiling: 5, remaining: 5, revision: 1 },
  ],
  mediaCaps: { maxImages: 20, maxVideos: 2, maxVideoDurationSeconds: 600 },
  storage: {
    usedBytes: 1024,
    reservedBytes: 0,
    pendingCleanupBytes: 0,
    ceilingBytes: null,
    remainingBytes: null,
    revision: 1,
  },
};

const storage: StoragePoolView = {
  usedBytes: 1024,
  reservedBytes: 2048,
  pendingCleanupBytes: 0,
  ceilingBytes: 1048576,
  remainingBytes: 1046528,
  revision: 2,
};

const requests: QuotaRequestListData = {
  requests: [
    {
      requestId: "44444444-4444-4444-8444-444444444444",
      familyId,
      userId: actorId,
      feature: "memories",
      requestedCeiling: 10,
      reason: "มีเรื่องเล่าเพิ่ม",
      status: "pending",
      grantedCeiling: null,
      decidedByUserId: null,
      decidedAt: null,
      decisionReason: null,
      closedAt: null,
      revision: 1,
      createdAt: "2026-12-31T00:00:00.000Z",
      updatedAt: "2026-12-31T00:00:00.000Z",
    },
  ],
  pageInfo: { nextCursor: null, hasMore: false },
};

function render(canManage: boolean) {
  return renderToStaticMarkup(
    <QuotaExplorer
      familyId={familyId}
      actorId={actorId}
      canManage={canManage}
      initialOwnQuotas={ownQuotas}
      initialOwnRequests={requests}
      initialManagerRequests={
        canManage ? requests : { requests: [], pageInfo: { nextCursor: null, hasMore: false } }
      }
      storage={storage}
      members={[
        { userId: actorId, username: "owner1", roles: ["family_owner"] },
        { userId: otherUserId, username: "member1", roles: ["family_viewer"] },
      ]}
    />,
  );
}

describe("QuotaExplorer", () => {
  it("renders own quotas, request form, request history, storage, and manager controls for managers", () => {
    const html = render(true);
    expect(html).toContain("โควตาของฉัน");
    expect(html).toContain("เต็มเพดาน");
    expect(html).toContain("ขอเพิ่มโควตา");
    expect(html).toContain('id="quota-request-ceiling"');
    expect(html).toContain("คำขอของฉัน");
    expect(html).toContain("ยกเลิกคำขอ");
    expect(html).toContain("พื้นที่จัดเก็บของครอบครัว");
    expect(html).toContain("1,024 ไบต์");
    expect(html).toContain("1,048,576 ไบต์");
    expect(html).toContain("จัดการโควตาสมาชิกและคำขอ");
    expect(html).toContain('id="quota-manager-member"');
    expect(html).toContain("คำขอเพิ่มโควตาทั้งหมดในครอบครัว");
    expect(html).toContain("owner1");
  });

  it("hides manager controls and shows the permission note for non-managers", () => {
    const html = render(false);
    expect(html).toContain("โควตาของฉัน");
    expect(html).toContain("พื้นที่จัดเก็บของครอบครัว");
    expect(html).not.toContain("จัดการโควตาสมาชิกและคำขอ");
    expect(html).not.toContain('id="quota-manager-member"');
    expect(html).toContain("เฉพาะเจ้าของครอบครัวหรือผู้มีสิทธิ์จัดการโควตาจึงปรับเพดานและพิจารณาคำขอได้");
  });
});
