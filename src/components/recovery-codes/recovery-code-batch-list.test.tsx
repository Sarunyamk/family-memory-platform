import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecoveryCodeBatchList } from "./recovery-code-batch-list";

const codes = Array.from(
  { length: 10 },
  (_, index) => `${String.fromCharCode(65 + index).repeat(21)}A`,
);

describe("RecoveryCodeBatchList", () => {
  it("renders ten monospace codes in a labelled list with copy-all", () => {
    const html = renderToStaticMarkup(<RecoveryCodeBatchList codes={codes} />);
    expect(html).toContain('aria-label="รายการรหัสกู้คืน 10 รหัส"');
    expect(html.match(/<li/g)?.length).toBe(10);
    for (const code of codes) expect(html).toContain(code);
    expect(html).toContain("font-mono");
    expect(html).toContain("คัดลอกรหัสทั้งหมด");
  });
});
