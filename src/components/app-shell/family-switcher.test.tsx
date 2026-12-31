import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FamilySwitcher } from "./family-switcher";

vi.mock("next/navigation", () => ({
  usePathname: () => "/families/family-a/members",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("FamilySwitcher", () => {
  it("renders a labeled family select with the current family selected", () => {
    const html = renderToStaticMarkup(
      <FamilySwitcher
        families={[
          { id: "family-a", name: "ครอบครัวเอ" },
          { id: "family-b", name: "ครอบครัวบี" },
        ]}
        currentFamilyId="family-a"
        currentRoleLabel="เจ้าของครอบครัว"
        variant="rail"
      />,
    );
    expect(html).toContain("สลับครอบครัว");
    expect(html).toContain("<select");
    expect(html).toContain("ครอบครัวเอ");
    expect(html).toContain("ครอบครัวบี");
    expect(html).toContain("เจ้าของครอบครัว");
  });

  it("omits the role label in header variant", () => {
    const html = renderToStaticMarkup(
      <FamilySwitcher
        families={[
          { id: "family-a", name: "ครอบครัวเอ" },
          { id: "family-b", name: "ครอบครัวบี" },
        ]}
        currentFamilyId="family-a"
        currentRoleLabel="เจ้าของครอบครัว"
        variant="header"
      />,
    );
    expect(html).toContain("สลับครอบครัว");
    expect(html).not.toContain("เจ้าของครอบครัว");
  });
});
