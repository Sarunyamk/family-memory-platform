import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AdminStorageOverview } from "../types";
import { AdminStorageExplorer } from "./admin-storage-explorer";

const familyId = "11111111-1111-4111-8111-111111111111";
const requestPendingId = "22222222-2222-4222-8222-222222222222";
const requestApprovedId = "33333333-3333-4333-8333-333333333333";
const requestRejectedId = "44444444-4444-4444-8444-444444444444";

const overview: AdminStorageOverview = {
  system: {
    usedBytes: 1_048_576,
    reservedBytes: 2_000_000,
    pendingCleanupBytes: 0,
    totalTrackedBytes: 3_048_576,
    capBytes: 4_000_000_000,
    remainingBytes: 3_996_951_424,
  },
  families: [
    {
      familyId,
      familyName: "ครอบครัวทดสอบ",
      usedBytes: 1_048_576,
      reservedBytes: 2_000_000,
      pendingCleanupBytes: 0,
      ceilingBytes: 500_000_000,
      remainingBytes: 496_951_424,
      revision: 2,
    },
  ],
  storageRequests: [
    {
      requestId: requestPendingId,
      familyId,
      familyName: "ครอบครัวทดสอบ",
      requesterUserId: "55555555-5555-4555-8555-555555555555",
      requesterUsername: "owner1",
      requestedBytes: 800_000_000,
      reason: "ต้องการพื้นที่เพิ่ม",
      status: "pending",
      grantedBytes: null,
      decidedByUserId: null,
      decidedByUsername: null,
      decidedAt: null,
      decisionReason: null,
      closedAt: null,
      revision: 1,
      createdAt: "2027-01-01T03:00:00.000Z",
      updatedAt: "2027-01-01T03:00:00.000Z",
    },
    {
      requestId: requestApprovedId,
      familyId,
      familyName: "ครอบครัวทดสอบ",
      requesterUserId: "55555555-5555-4555-8555-555555555555",
      requesterUsername: "owner1",
      requestedBytes: 1_200_000_000,
      reason: null,
      status: "approved",
      grantedBytes: 900_000_000,
      decidedByUserId: "66666666-6666-4666-8666-666666666666",
      decidedByUsername: "admin1",
      decidedAt: "2027-01-01T04:00:00.000Z",
      decisionReason: null,
      closedAt: "2027-01-01T04:00:00.000Z",
      revision: 2,
      createdAt: "2027-01-01T02:00:00.000Z",
      updatedAt: "2027-01-01T04:00:00.000Z",
    },
    {
      requestId: requestRejectedId,
      familyId,
      familyName: "ครอบครัวทดสอบ",
      requesterUserId: "55555555-5555-4555-8555-555555555555",
      requesterUsername: "owner1",
      requestedBytes: 2_000_000_000,
      reason: "ขอเพิ่มอีก",
      status: "rejected",
      grantedBytes: null,
      decidedByUserId: "66666666-6666-4666-8666-666666666666",
      decidedByUsername: "admin1",
      decidedAt: "2027-01-01T05:00:00.000Z",
      decisionReason: "พื้นที่รวมไม่พอ",
      closedAt: "2027-01-01T05:00:00.000Z",
      revision: 2,
      createdAt: "2027-01-01T01:00:00.000Z",
      updatedAt: "2027-01-01T05:00:00.000Z",
    },
  ],
};

describe("AdminStorageExplorer", () => {
  it("renders system cap, family quota form, and storage request decision controls", () => {
    const html = renderToStaticMarkup(<AdminStorageExplorer initialOverview={overview} />);
    expect(html).toContain("ภาพรวมพื้นที่ทั้งระบบ");
    expect(html).toContain("4 GB (4,000,000,000 ไบต์)");
    expect(html).toContain("SYSTEM_STORAGE_CAP_BYTES");
    expect(html).toContain("พื้นที่จัดเก็บรายครอบครัว");
    expect(html).toContain("ครอบครัวทดสอบ");
    expect(html).toContain("500 MB (500,000,000 ไบต์)");
    expect(html).toContain(`id="admin-storage-cap-${familyId}"`);
    expect(html).toContain(`id="admin-storage-cap-unit-${familyId}"`);
    expect(html).toContain('value="500"');
    expect(html).toContain("บันทึกเพดานพื้นที่");
    expect(html).toContain("คำขอเพิ่มพื้นที่จัดเก็บ");
    expect(html).toContain(`id="admin-storage-approve-${requestPendingId}"`);
    expect(html).toContain(`id="admin-storage-approve-unit-${requestPendingId}"`);
    expect(html).toContain('value="800"');
    expect(html).toContain(`id="admin-storage-reject-reason-${requestPendingId}"`);
    expect(html.match(/>อนุมัติคำขอ<\/button>/g)?.length).toBe(1);
    expect(html.match(/>ปฏิเสธคำขอ<\/button>/g)?.length).toBe(1);
    expect(html).toContain("owner1");
    expect(html).toContain("รอพิจารณา");
  });

  it("shows non-pending request history without decision forms", () => {
    const html = renderToStaticMarkup(<AdminStorageExplorer initialOverview={overview} />);
    expect(html).toContain("อนุมัติแล้ว");
    expect(html).toContain("900 MB (900,000,000 ไบต์)");
    expect(html).toContain("ปฏิเสธแล้ว");
    expect(html).toContain("พื้นที่รวมไม่พอ");
    expect(html).toContain("admin1");
    expect(html).not.toContain(`id="admin-storage-approve-${requestApprovedId}"`);
    expect(html).not.toContain(`id="admin-storage-reject-reason-${requestRejectedId}"`);
  });

  it("renders empty states and unset system cap", () => {
    const empty: AdminStorageOverview = {
      system: {
        usedBytes: 0,
        reservedBytes: 0,
        pendingCleanupBytes: 0,
        totalTrackedBytes: 0,
        capBytes: null,
        remainingBytes: null,
      },
      families: [],
      storageRequests: [],
    };
    const html = renderToStaticMarkup(<AdminStorageExplorer initialOverview={empty} />);
    expect(html).toContain("ยังไม่ได้กำหนดเพดานรวมระบบ");
    expect(html).toContain("ยังไม่มีครอบครัวในระบบ");
    expect(html).toContain("ยังไม่มีคำขอเพิ่มพื้นที่จัดเก็บ");
    expect(html).not.toContain("บันทึกเพดานพื้นที่");
    expect(html).not.toContain(">อนุมัติคำขอ</button>");
  });
});
