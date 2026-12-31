import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CapabilityOverrideForm } from "./capability-override-form";

describe("CapabilityOverrideForm", () => {
  it("renders capability, scope, effect, reason fields and group note for a member without groups", () => {
    const html = renderToStaticMarkup(
      <CapabilityOverrideForm
        target={{
          userId: "11111111-1111-4111-8111-111111111111",
          username: "member1",
          status: "active",
          roles: ["family_viewer"],
          joinedAt: "2026-12-31T00:00:00.000Z",
        }}
        groups={[]}
        authorizationRevision={2}
        onSetOverride={async () => ({
          ok: false,
          error: { code: "TEST", message: "test" },
          requestId: "test",
        })}
      />,
    );
    expect(html).toContain('id="access-override-capability"');
    expect(html).toContain("จัดการสมาชิกและความสัมพันธ์ (graph.manage)");
    expect(html).toContain('id="access-override-scope"');
    expect(html).toContain('id="access-override-effect"');
    expect(html).toContain('id="access-override-reason"');
    expect(html).toContain("บันทึก override");
    expect(html).toContain("deny ชนะ role preset");
  });
});
