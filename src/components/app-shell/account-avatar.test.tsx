import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountAvatar } from "./account-avatar";

describe("AccountAvatar", () => {
  it("renders a decorative icon without visible text that breaks link label-in-name", () => {
    const html = renderToStaticMarkup(<AccountAvatar sizeClassName="size-9" />);
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain(">บ<");
  });
});
