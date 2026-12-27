import fs from "node:fs";
import { describe, expect, it } from "vitest";

const source = fs.readFileSync(new URL("./media-image.tsx", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");

describe("MediaImage load-in settle", () => {
  it("keeps the fallback mounted underneath and settles after image load", () => {
    expect(source).toContain('data-media-fallback="true"');
    expect(source).toContain('aria-hidden={showImage ? "true" : undefined}');
    expect(source).toContain("onLoad={handleLoad}");
    expect(source).toContain("our-media-image--settled");
    expect(source).toContain("requestAnimationFrame");
    expect(source).toContain("onError={() => setBrokenUrl(url)}");
  });

  it("uses opacity/transform only with no blur and respects reduced motion", () => {
    expect(css).toMatch(
      /\.our-media-image \{[\s\S]*?opacity: 0;[\s\S]*?transform: scale\(0\.985\);[\s\S]*?transition:/,
    );
    expect(css).toContain(".our-media-image--settled");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-media-image \{\s*opacity: 1;\s*transform: none;\s*transition: none;/,
    );
    const mediaImageBlock = css.slice(
      css.indexOf("/* MediaImage signed-image load-in settle"),
      css.indexOf("/* Mascot State Machine micro-kernels */"),
    );
    expect(mediaImageBlock).not.toContain("blur(");
  });
});
