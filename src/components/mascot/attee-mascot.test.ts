import fs from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ATTEE_MASCOT_BEHAVIORS,
  ATTEE_MASCOT_DEFAULT_LABELS,
  ATTEE_MASCOT_LONG_IDLE_MS,
  ATTEE_MASCOT_STATES,
} from "./mascot-state";

const source = fs.readFileSync(new URL("./attee-mascot.tsx", import.meta.url), "utf8");
const stateSource = fs.readFileSync(new URL("./mascot-state.ts", import.meta.url), "utf8");
const longIdleSource = fs.readFileSync(
  new URL("./use-mascot-long-idle.ts", import.meta.url),
  "utf8",
);
const pointerGazeSource = fs.readFileSync(
  new URL("./use-mascot-pointer-gaze.ts", import.meta.url),
  "utf8",
);

describe("AtteeMascot", () => {
  it("includes the separated arms-down layer from the v2 mascot concept", () => {
    expect(source).toContain('data-layer="attee-arms-down"');
    expect(source).toContain("M99 232c-11 18-17 40-13 65");
    expect(source).toContain("M201 232c11 18 17 40 13 65");
  });

  it("keeps the mascot illustration inside the palette tokens (no raw hex)", () => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).toContain("var(--or-attee-skin)");
    expect(stateSource).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("defines a central behavior for every mascot state", () => {
    expect(Object.keys(ATTEE_MASCOT_BEHAVIORS).sort()).toEqual([...ATTEE_MASCOT_STATES].sort());
    for (const state of ATTEE_MASCOT_STATES) {
      expect(ATTEE_MASCOT_BEHAVIORS[state].animate).toBeTruthy();
      expect(ATTEE_MASCOT_BEHAVIORS[state].transition).toBeTruthy();
    }
    expect(ATTEE_MASCOT_BEHAVIORS.searching.accessory).toBe("magnifier");
    expect(ATTEE_MASCOT_BEHAVIORS.loading.accessory).toBe("watering");
    expect(ATTEE_MASCOT_BEHAVIORS.success.accessory).toBe("sparkles");
    expect(ATTEE_MASCOT_BEHAVIORS.error.accessory).toBe("question");
    expect(ATTEE_MASCOT_BEHAVIORS.timeCapsule.accessory).toBe("gift");
    expect(ATTEE_MASCOT_DEFAULT_LABELS.welcome).toContain("โบกมือ");
  });

  it("uses ambient visibility pausing, state data, and tap interaction hooks", () => {
    expect(source).toContain("useAmbientActive");
    expect(source).toContain("data-mascot-state={effectiveState}");
    expect(source).toContain('role={interactive ? "button" : undefined}');
    expect(source).toContain("attee-eye");
    expect(source).toContain("<AtteeMascotAccessory");
  });

  it("auto-settles idle mascots into longIdle with activity and visibility resets", () => {
    expect(ATTEE_MASCOT_LONG_IDLE_MS).toBeGreaterThan(0);
    expect(source).toContain("useMascotLongIdle");
    expect(source).toContain("longIdleAfterMs");
    expect(source).toContain("motionKey");
    expect(longIdleSource).toContain("ATTEE_MASCOT_LONG_IDLE_MS");
    expect(longIdleSource).toContain("setLongIdle");
    expect(longIdleSource).toContain('document.addEventListener("pointerdown", reset');
    expect(longIdleSource).toContain('document.addEventListener("keydown", reset');
  });

  it("pans idle mascot eyes with active visibility pausing and reduced-motion off", () => {
    const css = fs.readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    expect(source.match(/attee-eye-gaze/g)?.length).toBe(2);
    expect(source).toContain("data-mascot-active");
    expect(css).toContain("@keyframes att-e-gaze");
    expect(css).toContain('[data-mascot-active="false"] .attee-eye-gaze');
    expect(css).toContain('[data-mascot-state="idle"] .attee-eye-gaze');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.attee-eye,\s*\.attee-eye-gaze,/,
    );
  });

  it("wires mouse pointer gaze for idle states with scripted fallback and cleanup", () => {
    const css = fs.readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    expect(source).toContain("useMascotPointerGaze");
    expect(source).toContain('effectiveState === "idle" || effectiveState === "longIdle"');
    expect(source).toContain("reduceMotion: Boolean(reduceMotion)");
    expect(pointerGazeSource).toContain('MASCOT_GAZE_ATTRIBUTE = "data-mascot-gaze"');
    expect(pointerGazeSource).toContain('addEventListener("pointermove"');
    expect(pointerGazeSource).toContain('addEventListener("mouseout"');
    expect(pointerGazeSource).toContain('addEventListener("blur"');
    expect(pointerGazeSource).toContain("if (!active || !enabled || reduceMotion)");
    expect(pointerGazeSource).toContain("removeAttribute(MASCOT_GAZE_ATTRIBUTE)");
    expect(css).toMatch(
      /\[data-mascot-gaze="pointer"\] \.attee-eye-gaze \{\s*animation: none;\s*transform: translate\(var\(--attee-gaze-x, 0px\), var\(--attee-gaze-y, 0px\)\);/,
    );
  });
});
