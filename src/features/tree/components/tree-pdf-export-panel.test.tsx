import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TreePdfExportPanel } from "./tree-pdf-export-panel";

const FAMILY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("TreePdfExportPanel", () => {
  it("renders the scope selector, create action, and active-slot note without a preview", () => {
    const html = renderToStaticMarkup(
      <TreePdfExportPanel
        familyId={FAMILY_ID}
        activeGroupId={null}
        activeGroupName={null}
        generationValues={[1, 2, 3]}
        branchRootConfigured={true}
      />,
    );
    expect(html).toContain("ส่งออกผังเป็น PDF");
    expect(html).toContain("สร้างตัวอย่าง PDF");
    expect(html).toContain("ทั้งผัง");
    expect(html).toContain("สาขา");
    expect(html).toContain("ช่วงรุ่น");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("ช่องไฟล์ส่งออกที่ใช้งานอยู่ 1 ช่อง");
    expect(html).not.toContain("ตัวอย่างไฟล์ PDF");
    expect(html).not.toContain("บันทึกไฟล์ PDF");
    expect(html).not.toContain("<iframe");
  });
});
