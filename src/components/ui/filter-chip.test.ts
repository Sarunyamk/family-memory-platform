import fs from "node:fs";
import { describe, expect, it } from "vitest";

const componentSource = fs.readFileSync(new URL("./filter-chip.tsx", import.meta.url), "utf8");
const constantsSource = fs.readFileSync(
  new URL("../../lib/constants/ui/filter-chip.ts", import.meta.url),
  "utf8",
);

describe("FilterChip feedback states", () => {
  it("supports native disabled and busy feedback with visible disabled styling", () => {
    expect(componentSource).toContain("disabled?: boolean;");
    expect(componentSource).toContain('"aria-busy"?: boolean;');
    expect(componentSource).toContain("disabled={disabled}");
    expect(componentSource).toContain("aria-busy={ariaBusy ? true : undefined}");
    expect(componentSource).toContain("disabled = false");
    expect(constantsSource).toContain("disabled:cursor-not-allowed disabled:opacity-60");
    expect(constantsSource).toContain("aria-disabled:pointer-events-none aria-disabled:opacity-60");
  });
});
