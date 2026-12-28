import fs from "node:fs";
import { describe, expect, it } from "vitest";

const chipSource = fs.readFileSync(new URL("./memory-like-chip.tsx", import.meta.url), "utf8");
const controlSource = fs.readFileSync(
  new URL("./memory-like-control.tsx", import.meta.url),
  "utf8",
);
const cardSource = fs.readFileSync(new URL("./memory-card.tsx", import.meta.url), "utf8");
const explorerSource = fs.readFileSync(new URL("./memories-explorer.tsx", import.meta.url), "utf8");
const closingCardSource = fs.readFileSync(
  new URL("./memory-scene-closing-card.tsx", import.meta.url),
  "utf8",
);
const controlHookSource = fs.readFileSync(
  new URL("../hooks/use-memory-like-control.ts", import.meta.url),
  "utf8",
);
const explorerHookSource = fs.readFileSync(
  new URL("../hooks/use-memories-explorer.ts", import.meta.url),
  "utf8",
);

describe("Memory like feedback and repeat-press guard", () => {
  it("disables the chip and exposes busy state while a like toggle is pending", () => {
    expect(chipSource).toContain("disabled?: boolean;");
    expect(chipSource).toContain("busy?: boolean;");
    expect(chipSource).toContain(
      "<FilterChip pressed={pressed} onClick={onToggle} disabled={disabled} aria-busy={busy}>",
    );
    expect(controlSource).toContain("disabled={control.pending}");
    expect(controlSource).toContain("busy={control.pending}");
    expect(cardSource).toContain("likeDisabled?: boolean;");
    expect(cardSource).toContain("disabled={likePending || likeDisabled}");
    expect(cardSource).toContain("busy={likePending}");
    expect(explorerSource).toContain("likeDisabled={explorer.likePendingId !== null}");
    expect(closingCardSource).toContain("disabled={control.pending}");
    expect(closingCardSource).toContain("busy={control.pending}");
  });

  it("guards rapid repeat clicks synchronously before React re-renders", () => {
    expect(controlHookSource).toContain("const pendingRef = useRef(false);");
    expect(controlHookSource).toContain("if (!canToggle || pendingRef.current) return;");
    expect(controlHookSource).toContain("pendingRef.current = true;");
    expect(controlHookSource).toContain("pendingRef.current = false;");
    expect(explorerHookSource).toContain("const likePendingRef = useRef(false);");
    expect(explorerHookSource).toContain("if (likePendingRef.current) return;");
    expect(explorerHookSource).toContain("likePendingRef.current = true;");
    expect(explorerHookSource).toContain("likePendingRef.current = false;");
  });
});
