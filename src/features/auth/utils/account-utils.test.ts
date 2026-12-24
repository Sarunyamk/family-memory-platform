import { describe, expect, it } from "vitest";
import { resolvePlatformRoleLabel } from "./resolve-platform-role-label";

describe("resolvePlatformRoleLabel", () => {
  it("labels platform super admins and regular members", () => {
    expect(resolvePlatformRoleLabel("platform_super_admin")).toBe("ผู้ดูแลระบบแพลตฟอร์ม");
    expect(resolvePlatformRoleLabel(null)).toBe("สมาชิก");
    expect(resolvePlatformRoleLabel("unexpected")).toBe("สมาชิก");
  });
});
