import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FamilyCreationCard } from "./family-creation-card";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("FamilyCreationCard", () => {
  it("renders the creation form with default timezone and suggestions", () => {
    const html = renderToStaticMarkup(
      <FamilyCreationCard isFirstFamily={true} availableGrantCount={0} />,
    );
    expect(html).toContain("สร้างครอบครัวใหม่");
    expect(html).toContain("สร้างครอบครัวแรกของคุณ");
    expect(html).toContain('id="family-creation-name"');
    expect(html).toContain('id="family-creation-timezone"');
    expect(html).toContain('value="Asia/Bangkok"');
    expect(html).toContain('list="family-creation-timezone-options"');
    expect(html).toContain("สร้างครอบครัว");
  });

  it("shows the remaining creation grant count for an existing family user", () => {
    const html = renderToStaticMarkup(
      <FamilyCreationCard isFirstFamily={false} availableGrantCount={2} />,
    );
    expect(html).toContain("คุณมีสิทธิ์สร้างครอบครัวเพิ่มได้อีก 2 ครั้ง");
  });
});
