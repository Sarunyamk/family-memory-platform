import fs from "node:fs";
import { describe, expect, it } from "vitest";

const source = fs.readFileSync(new URL("./attee-mascot.tsx", import.meta.url), "utf8");

describe("AtteeMascot", () => {
  it("includes the separated arms-down layer from the v2 mascot concept", () => {
    expect(source).toContain('data-layer="attee-arms-down"');
    expect(source).toContain("M99 232c-11 18-17 40-13 65");
    expect(source).toContain("M201 232c11 18 17 40 13 65");
  });

  it("keeps the mascot illustration inside the palette tokens (no raw hex)", () => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).toContain("var(--or-attee-skin)");
  });
});
