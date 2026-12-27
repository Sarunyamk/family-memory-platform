import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
const consumers = [
  "../../components/motion/verified-notice.tsx",
  "../../features/memories/components/memory-lifecycle-actions.tsx",
  "../../features/memories/components/memory-scene-manager.tsx",
  "../../features/memories/components/memories-explorer.tsx",
  "../../features/members/components/member-profile-form.tsx",
  "../../features/members/components/member-image-manager.tsx",
  "../../features/tree/components/tree-root-setter.tsx",
  "../../features/auth/components/auth-error-summary.tsx",
  "../../features/auth/components/sign-out-button.tsx",
  "../../features/media/components/media-library-picker.tsx",
];

describe("notice reveal micro-motion", () => {
  it("fades and slides notices with opacity/transform only under motion-safe", () => {
    expect(css).toMatch(
      /@keyframes our-notice-in \{\s*from \{\s*opacity: 0;\s*transform: translateY\(-6px\);\s*\}\s*to \{\s*opacity: 1;\s*transform: translateY\(0\);\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.our-notice-reveal \{\s*animation: our-notice-in 220ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\) both;\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-notice-reveal \{\s*animation: none;\s*opacity: 1;\s*transform: none;\s*\}\s*\}/,
    );
  });

  it("is applied to existing status and error notices without JS delays", () => {
    for (const relativePath of consumers) {
      const source = fs.readFileSync(new URL(relativePath, import.meta.url), "utf8");
      expect(source).toContain("our-notice-reveal");
    }
    const cssBlock = css.slice(
      css.indexOf("/* Status/error notice micro-motion"),
      css.indexOf("/* Mascot State Machine micro-kernels */"),
    );
    expect(cssBlock).not.toContain("blur(");
    expect(cssBlock).not.toContain("display: none");
    expect(cssBlock).not.toContain("animation-delay");
  });
});
