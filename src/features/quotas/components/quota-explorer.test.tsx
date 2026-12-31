import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type {
  FamilyQuotasView,
  QuotaRequestListData,
  StoragePoolView,
  StorageRequestListData,
  StorageRequestView,
} from "../types";
import { QuotaExplorer } from "./quota-explorer";

const familyId = "11111111-1111-4111-8111-111111111111";
const actorId = "22222222-2222-4222-8222-222222222222";
const otherUserId = "33333333-3333-4333-8333-333333333333";
const storagePendingId = "55555555-5555-4555-8555-555555555555";
const storageApprovedId = "66666666-6666-4666-8666-666666666666";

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
    ceilingBytes: 500_000_000,
    remainingBytes: 499_998_976,
    revision: 1,
  },
};

const storage: StoragePoolView = {
  usedBytes: 1024,
  reservedBytes: 2048,
  pendingCleanupBytes: 0,
  ceilingBytes: 1_048_576,
  remainingBytes: 1_045_504,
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

const emptyStorageRequests: StorageRequestListData = {
  requests: [],
  pageInfo: { nextCursor: null, hasMore: false },
};

const storageRequests: StorageRequestListData = {
  requests: [
    {
      requestId: storagePendingId,
      familyId,
      requesterUserId: actorId,
      requestedBytes: 800_000_000,
      reason: "ต้องการพื้นที่สำหรับวิดีโอ",
      status: "pending",
      grantedBytes: null,
      decidedByUserId: null,
      decidedAt: null,
      decisionReason: null,
      closedAt: null,
      revision: 1,
      createdAt: "2027-01-01T03:00:00.000Z",
      updatedAt: "2027-01-01T03:00:00.000Z",
    } satisfies StorageRequestView,
    {
      requestId: storageApprovedId,
      familyId,
      requesterUserId: actorId,
      requestedBytes: 1_200_000_000,
      reason: null,
      status: "approved",
      grantedBytes: 900_000_000,
      decidedByUserId: otherUserId,
      decidedAt: "2027-01-01T04:00:00.000Z",
      decisionReason: null,
      closedAt: "2027-01-01T04:00:00.000Z",
      revision: 2,
      createdAt: "2027-01-01T02:00:00.000Z",
      updatedAt: "2027-01-01T04:00:00.000Z",
    } satisfies StorageRequestView,
  ],
  pageInfo: { nextCursor: null, hasMore: false },
};

function render(options: {
  canManage: boolean;
  isSuperAdmin?: boolean;
  canRequestStorage?: boolean;
  storageRequests?: StorageRequestListData;
}) {
  const {
    canManage,
    isSuperAdmin = false,
    canRequestStorage = false,
    storageRequests: storageRequestList = emptyStorageRequests,
  } = options;
  return renderToStaticMarkup(
    <QuotaExplorer
      familyId={familyId}
      actorId={actorId}
      isSuperAdmin={isSuperAdmin}
      canRequestStorage={canRequestStorage}
      canManage={canManage}
      initialOwnQuotas={ownQuotas}
      initialOwnRequests={requests}
      initialManagerRequests={
        canManage ? requests : { requests: [], pageInfo: { nextCursor: null, hasMore: false } }
      }
      storage={storage}
      storageRequests={storageRequestList}
      members={[
        { userId: actorId, username: "owner1", roles: ["family_owner"] },
        { userId: otherUserId, username: "member1", roles: ["family_viewer"] },
      ]}
    />,
  );
}

describe("QuotaExplorer", () => {
  it("renders own quotas, request form, request history, decimal storage, and manager controls", () => {
    const html = render({ canManage: true });
    expect(html).toContain("โควตาของฉัน");
    expect(html).toContain("เต็มเพดาน");
    expect(html).toContain("ขอเพิ่มโควตา");
    expect(html).toContain('id="quota-request-ceiling"');
    expect(html).toContain("คำขอของฉัน");
    expect(html).toContain("ยกเลิกคำขอ");
    expect(html).toContain("พื้นที่จัดเก็บของครอบครัว");
    expect(html).toContain("1,024 ไบต์");
    expect(html).toContain("1.05 MB (1,048,576 ไบต์)");
    expect(html).toContain("1.05 MB (1,045,504 ไบต์)");
    expect(html).toContain("จัดการโควตาสมาชิกและคำขอ");
    expect(html).toContain('id="quota-manager-member"');
    expect(html).toContain("คำขอเพิ่มโควตาทั้งหมดในครอบครัว");
    expect(html).toContain("owner1");
    expect(html).not.toContain('id="storage-request-bytes"');
    expect(html).not.toContain("คำขอเพิ่มพื้นที่ของครอบครัว");
  });

  it("hides manager controls and shows the permission note for non-managers", () => {
    const html = render({ canManage: false });
    expect(html).toContain("โควตาของฉัน");
    expect(html).toContain("พื้นที่จัดเก็บของครอบครัว");
    expect(html).not.toContain("จัดการโควตาสมาชิกและคำขอ");
    expect(html).not.toContain('id="quota-manager-member"');
    expect(html).toContain("เฉพาะผู้ดูแลระบบแพลตฟอร์มจึงปรับเพดานพื้นที่ได้");
    expect(html).not.toContain('id="storage-request-bytes"');
    expect(html).not.toContain("คำขอเพิ่มพื้นที่ของครอบครัว");
  });

  it("renders the storage request form and empty list for a Family Owner", () => {
    const html = render({ canManage: false, canRequestStorage: true });
    expect(html).toContain("ขอเพิ่มพื้นที่จัดเก็บ");
    expect(html).toContain('id="storage-request-bytes"');
    expect(html).toContain('id="storage-request-unit"');
    expect(html).toContain('id="storage-request-reason"');
    expect(html).toContain("ส่งคำขอเพิ่มพื้นที่");
    expect(html).toContain("คำขอเพิ่มพื้นที่ของครอบครัว");
    expect(html).toContain("ยังไม่มีคำขอเพิ่มพื้นที่");
    expect(html).toContain("เพดานปัจจุบัน: 1.05 MB (1,048,576 ไบต์)");
  });

  it("renders pending and approved storage requests and hides the form while pending", () => {
    const html = render({
      canManage: false,
      canRequestStorage: true,
      storageRequests,
    });
    expect(html).toContain("มีคำขอเพิ่มพื้นที่รอการพิจารณาอยู่แล้ว");
    expect(html).not.toContain('id="storage-request-bytes"');
    expect(html).toContain("ยกเลิกคำขอเพิ่มพื้นที่");
    expect(html).toContain("รอพิจารณา");
    expect(html).toContain("800 MB (800,000,000 ไบต์)");
    expect(html).toContain("อนุมัติแล้ว");
    expect(html).toContain("900 MB (900,000,000 ไบต์)");
    expect(html).toContain("1.2 GB (1,200,000,000 ไบต์)");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("shows the platform storage admin link instead of the FO request form for Super Admin", () => {
    const html = render({ canManage: true, isSuperAdmin: true, canRequestStorage: false });
    expect(html).toContain("จัดการพื้นที่จัดเก็บ");
    expect(html).toContain('href="/admin/storage"');
    expect(html).toContain("คุณเป็นผู้ดูแลระบบแพลตฟอร์ม");
    expect(html).not.toContain('id="storage-request-bytes"');
    expect(html).not.toContain("คำขอเพิ่มพื้นที่ของครอบครัว");
  });
});
