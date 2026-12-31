import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountRecoveryCodesExplorer } from "./account-recovery-codes-explorer";
import { IssuedRecoveryCodesNotice } from "./issued-recovery-codes-notice";

const codes = Array.from(
  { length: 10 },
  (_, index) => `${String.fromCharCode(65 + index).repeat(21)}A`,
);

describe("AccountRecoveryCodesExplorer", () => {
  it("renders the empty state with an issue action and fresh-session note", () => {
    const html = renderToStaticMarkup(
      <AccountRecoveryCodesExplorer
        initialStatus={{ activeCount: 0, latestBatchCreatedAt: null }}
      />,
    );
    expect(html).toContain("ชุดรหัสกู้คืนของคุณ");
    expect(html).toContain("ยังไม่มีรหัสกู้คืนที่ใช้งานได้");
    expect(html).toContain("สร้างชุดรหัสกู้คืน");
    expect(html).toContain("ภายใน 10 นาที");
    expect(html).not.toContain("สร้างชุดรหัสใหม่");
    expect(html).not.toContain("ชุดรหัสกู้คืนถูกสร้างแล้ว");
    expect(html).not.toContain('role="alertdialog"');
  });

  it("renders the active batch count, creation time, and rotate action", () => {
    const html = renderToStaticMarkup(
      <AccountRecoveryCodesExplorer
        initialStatus={{ activeCount: 10, latestBatchCreatedAt: "2027-01-01T03:00:00.000Z" }}
      />,
    );
    expect(html).toContain("มีรหัสกู้คืนที่ใช้งานได้ 10 รหัส");
    expect(html).toContain("สร้างชุดล่าสุดเมื่อ 1 ม.ค. 2027 10:00");
    expect(html).toContain("สร้างชุดรหัสใหม่");
    expect(html).not.toContain("ยังไม่มีรหัสกู้คืนที่ใช้งานได้");
    expect(html).not.toContain('role="alertdialog"');
  });
});

describe("IssuedRecoveryCodesNotice", () => {
  it("lists ten codes in monospace with copy-all, once-only note, and dismiss control", () => {
    const html = renderToStaticMarkup(
      <IssuedRecoveryCodesNotice
        issued={{ recoveryCodes: codes, count: 10, createdAt: "2027-01-01T03:00:00.000Z" }}
        onDismiss={() => undefined}
      />,
    );
    expect(html).toContain("ชุดรหัสกู้คืนถูกสร้างแล้ว");
    expect(html).toContain("จะแสดงเพียงครั้งเดียวในหน้านี้");
    expect(html).toContain('aria-label="รายการรหัสกู้คืน 10 รหัส"');
    expect(html.match(/<li/g)?.length).toBe(10);
    for (const code of codes) expect(html).toContain(code);
    expect(html).toContain("font-mono");
    expect(html).toContain("คัดลอกรหัสทั้งหมด");
    expect(html).toContain("ซ่อนรหัสกู้คืน");
  });
});
