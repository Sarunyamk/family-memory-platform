import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PassphraseField } from "./passphrase-field";

describe("PassphraseField", () => {
  it("keeps visible toggle text as the accessible name and full label as title", () => {
    const html = renderToStaticMarkup(<PassphraseField id="passphrase" label="รหัสผ่าน" />);
    expect(html).toContain('title="แสดงรหัสผ่าน"');
    expect(html).not.toContain('aria-label="แสดงรหัสผ่าน"');
    expect(html).toContain(">แสดง</button>");
  });
});
