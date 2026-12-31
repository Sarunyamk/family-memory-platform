import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FamilySettingsForm } from "./family-settings-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("FamilySettingsForm", () => {
  it("renders labelled name/timezone fields, timezone suggestions, and actions", () => {
    const html = renderToStaticMarkup(
      <FamilySettingsForm
        familyId="family-1"
        initialName="ครอบครัวทดสอบ"
        initialTimezone="Asia/Bangkok"
        initialSettingsRevision={1}
      />,
    );
    expect(html).toContain("ชื่อและเขตเวลาครอบครัว");
    expect(html).toContain('id="family-settings-name"');
    expect(html).toContain('id="family-settings-timezone"');
    expect(html).toContain('list="family-settings-timezone-options"');
    expect(html).toContain('<option value="Asia/Bangkok"');
    expect(html).toContain("บันทึกการตั้งค่า");
    expect(html).toContain("รีเซ็ต");
  });
});
